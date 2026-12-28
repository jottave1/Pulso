const isDeezer=track=>/^deezer:[1-9][0-9]{0,17}$/.test(track?.id)
const wordsKey=value=>tokens(value).join(' ')
const shortTitle=title=>title.replace(/\s*[(\[](?:official (?:music )?(?:audio|video)|clipe oficial|video oficial|official lyric video)[)\]]\s*$/i,'').trim()
const shortArtist=artist=>artist.replace(/\s*-\s*Topic$/i,'').trim()

// Somente título e artista. O player e os limites de acesso pertencem ao Deezer.
async function deezerCatalog(query){
 const response=await fetch('/api/deezer?q='+encodeURIComponent(query))
 if(!response.ok)throw Error('Não consegui consultar o Deezer agora.')
 const data=await response.json()
 return data.filter(isDeezer).map(normalize)
}

function bestMatch(rows,query,tracks){
 const q=wordsKey(query)
 const exact=rows.filter(item=>{
  const title=wordsKey(item.title),artist=wordsKey(item.channel)
  if(!title||!artist)return false
  if(q===title+' '+artist||q===artist+' '+title)return true
  if(q!==title)return false
  return tracks.some(t=>{
   const source=wordsKey(shortArtist(t.channel))
   return wordsKey(shortTitle(t.title))===title&&(' '+source+' ').includes(' '+artist+' ')
  })
 })
 return new Set(exact.map(row=>wordsKey(row.channel))).size===1?exact[0]:null
}

async function onlineAlternative(query,serial){
 if(!navigator.onLine||!query||serial!==revision)return
 const active=()=>serial===revision&&tab==='results'
 if(!active())return
 const originals=[...externalTracks.values()]
 notice('Procurando no Deezer…')
 try{
  const found=await deezerCatalog(query)
  if(!active())return
  const chosen=bestMatch(found,query,originals)
  const terms=tokens(query)
  const options=found.filter(t=>{
   const names=tokens(t.title+' '+t.channel)
   return terms.length&&terms.every(w=>names.includes(w))
  })
  results=chosen?[chosen,...options.filter(t=>t.id!==chosen.id)]:options
  covers()
  if(chosen&&chosen.id===current?.id){
   notice('Use os controles do Deezer no player acima.')
   $('stage').scrollIntoView({block:'center',behavior:'smooth'})
  }else if(chosen&&!playing&&!loading){
   select(chosen)
  }else if(results.length){
   notice('Encontrei opções no Deezer. Escolha Tocar agora para ouvir no Pulso.')
  }else notice('Nenhuma correspondência no Deezer. Inclua o nome do artista na busca.')
 }catch(error){
  if(active())notice(error.message)
 }
}

async function switchOnline(track,serial){
 const active=()=>current===track&&revision===serial&&failed
 try{
  let info=track
  if(!track.title||track.title.includes(track.id)||track.channel==='YouTube'){
   const res=await fetch('/api/info?id='+track.id)
   if(!res.ok||!active())return
   info=await res.json()
  }
  if(!active())return
  const artist=shortArtist(info.channel)
  const name=shortTitle(info.title)
  const query=wordsKey(name).startsWith(wordsKey(artist)+' ')?name:artist+' '+name
  if(!query.trim()||query.length>150)return
  const found=await deezerCatalog(query)
  if(!active())return
  const match=bestMatch(found,query,[info])
  if(match)return select(match)
  if(found.length){
   results=found
   show('results')
   notice('Escolha a versão do Deezer abaixo para ouvir aqui.')
   $('heading').scrollIntoView({block:'start',behavior:'smooth'})
  }
 }catch{
  if(active())$('notice').prepend('O Deezer não respondeu. ')
 }
}

function removeWidget(){
 const frame=$('deezerFrame')
 if(!frame)return
 frame.remove()
 document.body.classList.remove('deezer')
 for(const id of ['play','repeat','mute','volume','restart'])$(id).disabled=false
}

function mountWidget(track){
 if(player?.destroy)player.destroy()
 player=null
 ready=playing=loading=failed=false
 if(!$('player')){
  const node=document.createElement('div')
  node.id='player'
  $('stage').append(node)
 }
 $('art').hidden=true
 $('status').textContent='DEEZER · PLAYER OFICIAL'
 $('play').innerHTML=icon('play')
 $('seek').disabled=true
 $('seek').value=0
 $('elapsed').textContent=$('total').textContent='0:00'
 document.body.classList.add('deezer')
 for(const id of ['play','repeat','mute','volume','restart'])$(id).disabled=true
 const embed=document.createElement('iframe')
 embed.id='deezerFrame'
 embed.title='Deezer · '+track.title
 embed.allow='autoplay; encrypted-media; fullscreen'
 embed.src='https://widget.deezer.com/widget/dark/track/'+track.id.slice(7)+'?autoplay=1'
 $('stage').append(embed)
 state.history=[track,...state.history.filter(x=>x.id!==track.id)].slice(0,30)
 show(tab)
 notice('Use os controles do Deezer acima. Se o som não começar, toque em ▶ no próprio widget. Pode ser apenas uma prévia.')
 $('stage').scrollIntoView({block:'center',behavior:'smooth'})
}
