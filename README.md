# Pulso

Monte sua fila de músicas com vídeos do YouTube. Busque pelo nome ou cole um link, guarde seus **favoritos** e reencontre o que ouviu em **Recentes**.

![Pulso com capa central e atalhos laterais](docs/player.png)

## Ouvir arquivos do dispositivo

Clique em **Adicionar áudios** para escolher arquivos individuais ou em **Escolher pasta** para abrir uma coleção. Busque pelo nome e clique em **Tocar agora**. Os arquivos selecionados têm prioridade na busca. O navegador reproduz o áudio diretamente, inclusive sem conexão.

Para a troca automática, use nomes como `Artista - Título.mp3`. Se o YouTube devolver erro 100, 101 ou 150 ao carregar um vídeo e houver uma única correspondência de título e artista, o Pulso tenta tocar o arquivo local. O navegador pode exigir um clique para começar. Quando a busca já recusou o vídeo antes do clique, use **Tocar arquivo do dispositivo** para escolher o áudio.

MP3, WAV, M4A, FLAC, AAC, OGG, Opus e WebM dependem dos codecs do navegador. O áudio permanece no dispositivo e deve ser selecionado novamente depois de recarregar a página. A biblioteca e os arquivos JSON guardam nomes e identificadores locais, sem copiar o conteúdo do áudio.

## Player

Toque no centro da capa para reproduzir ou pausar. A cor da capa aparece no fundo e no vidro ao redor do disco. O player do YouTube fica no canto inferior direito no computador e abaixo dos controles em telas estreitas.

- **+** abre a biblioteca, onde você pode escolher arquivos, consultar os favoritos e reorganizar a fila.
- A aba na lateral da capa mostra quantas músicas estão na fila. A coluna de capas vira uma faixa horizontal no celular.
- Pressione **/** para buscar, **Espaço** para tocar ou pausar e **Esc** para fechar a biblioteca.

## Usar

- Cole o link de um vídeo do YouTube na busca e pressione **Enter**. Se o navegador bloquear o início automático, toque no player.
- Com uma música tocando, cole outro link para adicionar à fila. O número na capa indica a posição. Toque no botão de reprodução da capa para ouvir imediatamente.
- Na **Fila**, toque no título para reproduzir, em **↑** para subir uma posição ou em **×** para remover. O botão de repetição alterna entre desligado, fila inteira e faixa atual.
- Arraste a barra de progresso ou use as setas do teclado com a barra selecionada. Ajuste o volume no controle de som.
- Use o coração para marcar favoritos. A aba **Recentes** guarda os últimos 30 vídeos reproduzidos.
- Em **Minha biblioteca**, exporte as listas para JSON antes de mudar de navegador. Importar um arquivo substitui as listas atuais após confirmação.

Após a primeira visita, o Pulso pode abrir offline com as listas locais. A reprodução e a pesquisa no YouTube exigem internet. O app não baixa áudio nem vídeo.

## Se o vídeo estiver indisponível

Para os erros **101 e 150**, use **Abrir no YouTube** ou escolha outra versão do vídeo. O canal restringiu a reprodução incorporada. No erro **153**, abra o endereço local pelo servidor e confira se o navegador permite enviar a referência do site. Consulte os [códigos do player](https://developers.google.com/youtube/iframe_api_reference#onError).

### Quando o YouTube recusa a faixa

Se o player retornar 101 ou 150, o Pulso separa as faixas restritas na lista **Abrir no YouTube**. Escolha uma delas para abrir o endereço original em outra aba. O YouTube decide se a reprodução está disponível para sua conta e região. Se uma faixa falhar depois da verificação e outra da mesma busca estiver preparada, **Testar outra versão** troca o vídeo no player.

### Deezer dentro do Pulso

Se o player do YouTube não conseguir preparar nenhum resultado, o Pulso consulta o catálogo do Deezer pelo título e artista. Quando a identificação é inequívoca e não há outra faixa tocando, o [widget oficial](https://widget.deezer.com/) abre dentro do Pulso e solicita reprodução automática. Em caso de dúvida, selecione a versão desejada.

Na reprodução, os erros 100, 101 e 150 acionam a procura por um arquivo local correspondente já selecionado e, em seguida, pela alternativa online. O Deezer determina se oferece apenas uma prévia. O navegador pode exigir um clique em Play. Use os controles do widget para volume, pausa e posição. Para passar à próxima faixa no Deezer, use a seta do Pulso.

O Pulso envia ao catálogo do Deezer os termos consultados quando precisa dessa alternativa. A API Flask recebe metadados e a reprodução fica no widget oficial.

Se o YouTube recusar a faixa e as alternativas não resolverem, o Pulso aguarda 1,2 segundo e avança para a próxima da fila. Você pode cancelar o avanço. A faixa recusada fica fora da repetição.

## Busca

Digite o nome da faixa e pressione **Enter**. Escolha **Tocar agora** na capa ou use **+** para guardar na fila. A busca funciona sem chave e combina a biblioteca local com os registros do [Wikidata](https://www.wikidata.org/wiki/Property:P1651) que possuem um identificador de vídeo do YouTube.

Se a primeira busca só encontrar vídeos bloqueados, o Pulso confere outras versões já encontradas e, se necessário, faz uma consulta extra por vídeos com letra, ao vivo ou acústicos. O app ignora IDs repetidos. Se nenhuma opção passar, aparecem atalhos para pesquisar no YouTube. Com a API oficial configurada, a consulta extra também usa a cota do projeto.

Antes de exibir uma capa, o Pulso pede ao [player oficial](https://developers.google.com/youtube/iframe_api_reference#cueVideoById) que prepare o vídeo sem tocar. Só entram na busca os itens que chegam ao estado **5 (preparado)**. A liberação vale por cinco minutos no app. Vídeos com erro 100, 101 ou 150 ficam fora das buscas por 15 minutos na aba. Se a consulta falhar, o app avisa.

A preparação não garante que o YouTube autorize o início da reprodução. Se nenhuma versão passar, tente a combinação de título e artista ou cole um link direto.

O catálogo colaborativo tem cobertura parcial. Se faltar um resultado, inclua o artista, experimente o nome original ou cole o link direto. Nessa modalidade, o nome exibido vem do cadastro da obra e a duração aparece ao carregar o player.

### Busca ampliada opcional

Para usar o catálogo oficial do YouTube, ative a **YouTube Data API v3** no [Google Cloud](https://console.cloud.google.com/apis/library/youtube.googleapis.com) e crie uma chave restrita a essa API. No PowerShell, defina a variável antes de iniciar o servidor na mesma janela:

```powershell
$env:YOUTUBE_API_KEY = Read-Host "Chave do YouTube" -MaskInput
python app.py
```

Use PowerShell 7 para o comando acima. A chave fica no servidor. Cada pesquisa consome cota da [API de busca](https://developers.google.com/youtube/v3/docs/search/list).

## Executar localmente

Com Python 3.11 ou superior, abra **Iniciar.bat** no Windows ou execute na pasta do projeto:

```sh
python -m pip install -r requirements.txt
python app.py
```

Abra **http://localhost:5098/** no navegador. Use esse endereço para o player do YouTube. O Flask continua ouvindo apenas na interface local do computador.

Se usava o endereço numérico, abra [as listas antigas](http://127.0.0.1:5098/?listas-antigas) no mesmo navegador, exporte o JSON e importe em localhost. Faça um backup das listas atuais antes de substituir os dados. O navegador mantém as duas bibliotecas separadas.

<img src="docs/celular.png" width="300" alt="Pulso em uma tela de celular">

## Tecnologia

Python e Flask para consultar o YouTube. HTML, CSS, JavaScript e Canvas para a interface e a onda da tela inicial. O [player oficial do YouTube](https://developers.google.com/youtube/iframe_api_reference) controla a reprodução. O navegador salva as listas em localStorage.

A escolha de localhost no iniciador e o avanço da fila após uma recusa seguem a ideia do [Plauer](https://github.com/gabrueldev/plauer). YouTube é uma marca do Google.
