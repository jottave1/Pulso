import os
import json
from urllib.parse import urlencode
from urllib.request import urlopen
from urllib.error import HTTPError, URLError
from flask import Flask, request, jsonify

app = Flask(__name__)


@app.get('/')
def index():
    return app.send_static_file('index.html')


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
        return jsonify([dict(id=item['id']['videoId'], title=item['snippet']['title'],
                             channel=item['snippet']['channelTitle']) for item in items])
    except HTTPError as error:
        if error.code in (400, 403):
            return jsonify(error='Confira a chave e a cota da YouTube Data API.'), 502
    except (URLError, TimeoutError, ValueError, KeyError):
        pass
    return jsonify(error='YouTube indisponível. Tente novamente ou cole um link.'), 502


if __name__ == '__main__':
    app.run('127.0.0.1', 5098)
