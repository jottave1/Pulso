import os
import re
from html import unescape
import json
from urllib.parse import urlencode
from urllib.request import urlopen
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


@app.get('/api/search')
def search():
    query = request.args.get('q', '').strip()
    if not 1 <= len(query) <= 150:
        return jsonify(error='Digite uma busca de até 150 caracteres.'), 400
    key = os.getenv('YOUTUBE_API_KEY')
    if not key:
        return jsonify(error='Busca interna sem chave configurada. Pesquise no YouTube e cole o link aqui.'), 503
    params = urlencode(dict(part='snippet', q=query, type='video', maxResults=10,
                            videoEmbeddable='true', videoSyndicated='true', key=key))
    try:
        with urlopen('https://www.googleapis.com/youtube/v3/search?' + params, timeout=10) as response:
            items = json.load(response)['items']
        times = durations(items, key)
        return jsonify([dict(id=item['id']['videoId'], title=unescape(item['snippet']['title']), duration=times.get(item['id']['videoId'], 0),
                             channel=item['snippet']['channelTitle']) for item in items])
    except HTTPError as error:
        if error.code in (400, 403):
            return jsonify(error='Confira a chave e a cota da YouTube Data API.'), 502
    except (URLError, TimeoutError, ValueError, KeyError):
        pass
    return jsonify(error='YouTube indisponível. Tente novamente ou cole um link.'), 502


if __name__ == '__main__':
    app.run('127.0.0.1', 5098)
