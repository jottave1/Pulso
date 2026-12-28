import os
import re
from html import unescape
import json
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from time import monotonic
from threading import Lock
from urllib.error import HTTPError, URLError
from flask import Flask, request, jsonify

app = Flask(__name__)


@app.get('/')
def index():
    return app.send_static_file('index.html')


@app.get('/sw.js')
def worker():
    return app.send_static_file('sw.js')


@app.get('/api/info')
def info():
    video = request.args.get('id', '')
    if not re.fullmatch(r'[A-Za-z0-9_-]{11}', video):
        return jsonify(error='ID inválido'), 400
    params = urlencode({'url': 'https://www.youtube.com/watch?v=' + video, 'format': 'json'})
    try:
        with urlopen('https://www.youtube.com/oembed?' + params, timeout=5) as res:
            data = json.load(res)
        return jsonify(title=data['title'], channel=data['author_name'])
    except (OSError, ValueError, KeyError):
        return jsonify(error='Metadados indisponíveis'), 502


def durations(items, key):
    ids = ','.join(item['id']['videoId'] for item in items)
    if not ids:
        return {}
    params = urlencode(dict(part='contentDetails', id=ids, key=key))
    times = {}
    try:
        with urlopen('https://www.googleapis.com/youtube/v3/videos?' + params, timeout=5) as res:
            for row in json.load(res)['items']:
                match = re.fullmatch(r'PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?', row['contentDetails']['duration'])
                if match:
                    h, m, s = [int(value or 0) for value in match.groups()]
                    times[row['id']] = h * 3600 + m * 60 + s
    except (OSError, ValueError, KeyError):
        pass
    return times


_cache = {}
_cache_lock = Lock()


def wikidata(**args):
    url = 'https://www.wikidata.org/w/api.php?' + urlencode(dict(format='json', **args))
    req = Request(url, headers={'User-Agent': 'Pulso/2.0 (https://github.com/jottave1/Pulso)'})
    with urlopen(req, timeout=7) as response:
        data = json.load(response)
    if 'error' in data:
        raise ValueError('Wikidata')
    return data


def field(entity, key):
    values = entity.get(key, {})
    return (values.get('pt') or values.get('en') or {}).get('value', '')


def claims(entity, prop):
    for claim in entity.get('claims', {}).get(prop, []):
        if claim.get('rank') != 'deprecated':
            yield claim['mainsnak'].get('datavalue', {}).get('value')


def catalog_search(query, alternate=False):
    # P1651 identifica o vídeo e P175, o intérprete da obra.
    words = ' '.join(re.findall(r'[^\W_]+', query, re.UNICODE))
    if not words:
        return []
    cache_key = (words.casefold(), alternate)
    with _cache_lock:
        entry = _cache.get(cache_key)
        if entry and monotonic() - entry[0] < 900:
            return entry[1]
    # A consulta alternativa também procura descrições e títulos de versões em inglês.
    expression = words + ' haswbstatement:P1651'
    if alternate:
        expression += ' (live OR lyrics OR acoustic OR "ao vivo" OR "com letra" OR "acustico" OR unplugged)'
    response = wikidata(action='query', list='search', srsearch=expression,
                        srlimit=15 if alternate else 10, srprop='', uselang='pt')
    ids = [r['title'] for r in response['query']['search'] if re.fullmatch(r'Q[0-9]+', r['title'])]
    if not ids:
        return []
    entities = wikidata(action='wbgetentities', ids='|'.join(ids), languages='pt|en',
                        props='labels|descriptions|claims')['entities']
    rows = []
    seen = set()
    for qid in ids:
        item = entities.get(qid, {})
        title = field(item, 'labels')
        if not title:
            continue
        artists = [a['id'] for a in claims(item, 'P175') if isinstance(a, dict) and 'id' in a][:3]
        for video in claims(item, 'P1651'):
            if not isinstance(video, str) or not re.fullmatch(r'[A-Za-z0-9_-]{11}', video) or video in seen:
                continue
            rows.append((dict(id=video, title=title, channel=field(item, 'descriptions') or 'YouTube'), artists))
            seen.add(video)
            if len(rows) == 10:
                break
        if len(rows) == 10:
            break
    artist_ids = sorted({artist for _, group in rows for artist in group})
    if artist_ids:
        try:
            names = wikidata(action='wbgetentities', ids='|'.join(artist_ids),
                             languages='pt|en', props='labels')['entities']
            for track, group in rows:
                labels = [field(names.get(i, {}), 'labels') for i in group]
                track['channel'] = ', '.join(filter(None, labels)) or track['channel']
        except (OSError, ValueError, KeyError):
            pass
    results = [track for track, _ in rows]
    with _cache_lock:
        if len(_cache) >= 80:
            _cache.pop(next(iter(_cache)))
        _cache[cache_key] = (monotonic(), results)
    return results


def public_search(query, alternate=False):
    try:
        return jsonify(catalog_search(query, alternate))
    except (OSError, ValueError, KeyError, TypeError):
        return jsonify(error='Catálogo indisponível. Tente novamente ou cole o link de um vídeo.'), 502


@app.get('/api/search')
def search():
    query = request.args.get('q', '').strip()
    if not 1 <= len(query) <= 150:
        return jsonify(error='Digite uma busca de até 150 caracteres.'), 400
    alternate = request.args.get('versions') == '1'
    title = request.args.get('title', '').strip()
    public_query = title if alternate and 0 < len(title) <= 150 else query
    key = os.getenv('YOUTUBE_API_KEY')
    if not key:
        return public_search(public_query, alternate)
    terms = query + ' lyrics|live|acoustic' if alternate else query
    params = urlencode(dict(part='snippet', q=terms, type='video', maxResults=10,
                            videoEmbeddable='true', videoSyndicated='true', key=key))
    try:
        with urlopen('https://www.googleapis.com/youtube/v3/search?' + params, timeout=10) as response:
            items = json.load(response)['items']
        times = durations(items, key)
        return jsonify([dict(id=item['id']['videoId'], title=unescape(item['snippet']['title']), duration=times.get(item['id']['videoId'], 0),
                             channel=item['snippet']['channelTitle']) for item in items])
    except HTTPError as error:
        if error.code in (400, 403):
            return public_search(public_query, alternate)
    except (URLError, TimeoutError, ValueError, KeyError):
        pass
    return jsonify(error='YouTube indisponível. Tente novamente ou cole um link.'), 502


@app.get('/api/deezer')
def deezer():
    """Somente metadados. A reprodução é responsabilidade do widget oficial."""
    query = request.args.get('q', '').strip()
    if not 1 <= len(query) <= 150 or '://' in query:
        return jsonify(error='Informe o nome da faixa e o artista.'), 400
    params = urlencode({'q': query, 'limit': 12})
    req = Request('https://api.deezer.com/search/track?' + params,
                  headers={'User-Agent': 'Pulso/2.1 (https://github.com/jottave1/Pulso)'})
    try:
        with urlopen(req, timeout=6) as response:
            rows = json.load(response)['data']
        matches = []
        seen = set()
        for row in rows:
            number = row.get('id')
            title = row.get('title')
            artist = (row.get('artist') or {}).get('name')
            if (type(number) is not int or number <= 0 or number in seen
                    or not isinstance(title, str) or not isinstance(artist, str)
                    or row.get('readable') is False):
                continue
            seen.add(number)
            matches.append(dict(id=f'deezer:{number}', title=title, channel=artist))
        return jsonify(matches)
    except (OSError, ValueError, TypeError, KeyError, AttributeError):
        return jsonify(error='Deezer indisponível. Tente de novo em instantes.'), 502


if __name__ == '__main__':
    app.run('127.0.0.1', 5098)
