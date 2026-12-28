# Pulso

Monte sua fila de músicas com vídeos do YouTube. Busque pelo nome ou cole um link, guarde seus **favoritos** e reencontre o que ouviu em **Recentes**.

![Pulso com o player e a fila lado a lado](docs/player.png)

## Usar

- Cole o link de um vídeo e pressione **Enter**. Se o navegador bloquear o início automático, toque no player do YouTube.
- Com uma música selecionada, cole outro link e toque em **+** para colocar o vídeo na fila. Use **↑** para adiantar uma faixa e **×** para removê-la.
- Toque no coração para favoritar. A aba **Recentes** guarda os últimos 30 vídeos reproduzidos.
- Embaralhe a fila ou ative a repetição para ouvir a mesma faixa novamente.

A fila, os favoritos e o histórico ficam neste navegador. Limpar os dados do site apaga essas listas. A reprodução requer internet e depende da permissão de incorporação de cada vídeo.

## Busca

Para pesquisar por título ou artista no Pulso, ative a **YouTube Data API v3** no [Google Cloud](https://console.cloud.google.com/apis/library/youtube.googleapis.com) e crie uma chave restrita a essa API. No PowerShell, defina a variável antes de iniciar o servidor na mesma janela:

```powershell
$env:YOUTUBE_API_KEY = Read-Host "Chave do YouTube" -MaskInput
python app.py
```

Use PowerShell 7 para o comando acima. A chave fica no servidor. Cada pesquisa consome cota da [API de busca](https://developers.google.com/youtube/v3/docs/search/list).

Sem a chave, digite o nome, abra **Pesquisar no YouTube** e cole o link do vídeo escolhido na barra do Pulso.

## Executar localmente

Com Python 3.11 ou superior, abra **Iniciar.bat** no Windows ou execute na pasta do projeto:

```sh
python -m pip install -r requirements.txt
python app.py
```

Abra **http://127.0.0.1:5098/** no navegador. Para usar a busca interna pela primeira vez, instale as dependências e siga a seção **Busca**.

<img src="docs/celular.png" width="300" alt="Pulso em uma tela de celular">

## Tecnologia

Python e Flask para consultar o YouTube. HTML, CSS, JavaScript e Canvas para a interface e a onda da tela inicial. O [player oficial do YouTube](https://developers.google.com/youtube/iframe_api_reference) controla a reprodução. O navegador salva as listas em localStorage.

Projeto independente inspirado no [Plauer](https://github.com/gabrueldev/plauer). YouTube é uma marca do Google.
