# Pulso

Monte sua fila de músicas com vídeos do YouTube. Busque pelo nome ou cole um link, guarde seus **favoritos** e reencontre o que ouviu em **Recentes**.

![Pulso com o player e a fila lado a lado](docs/player.png)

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

Abra **http://127.0.0.1:5098/** no navegador. Para usar a busca interna pela primeira vez, instale as dependências e siga a seção **Busca**.

<img src="docs/celular.png" width="300" alt="Pulso em uma tela de celular">

## Tecnologia

Python e Flask para consultar o YouTube. HTML, CSS, JavaScript e Canvas para a interface e a onda da tela inicial. O [player oficial do YouTube](https://developers.google.com/youtube/iframe_api_reference) controla a reprodução. O navegador salva as listas em localStorage.

Projeto independente inspirado no [Plauer](https://github.com/gabrueldev/plauer). YouTube é uma marca do Google.
