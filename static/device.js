// Apenas arquivos que a pessoa selecionou nesta aba. Nenhum upload.
const deviceFiles=new Map()
const isDevice=t=>t?.id?.startsWith('local:')
const localArtwork='/static/disco.svg'
const localKey=file=>'local:'+file.size+':'+file.lastModified+':'+file.name
const canon=value=>tokens(value).join(' ')
function fileTrack(file){
 const name=file.name.replace(/\.[^.]+$/,'').replace(/_/g,' ').trim()
 const parts=name.split(/\s+[–—-]\s+/)
 const channel=parts.length>1?parts.shift():'Neste dispositivo'
 return {id:localKey(file),title:parts.join(' - ')||name,channel,duration:0}
}
function deviceMatches(query){
 const terms=tokens(query)
 if(!terms.length)return []
 return [...deviceFiles.values()].map(fileTrack).filter(track=>{
  const words=tokens(track.title+' '+track.channel)
  return terms.every(term=>words.includes(term))
 })
}
function sameRecording(track){
 const name=canon(track.title.replace(/\s*[(\[](?:official (?:music )?video|clipe oficial|official audio)[)\]]\s*$/i,''))
 const artist=canon(track.channel.replace(/\s*-\s*Topic$/i,''))
 if(!name||!artist||artist==='youtube'||artist==='neste dispositivo')return
 const matches=[...deviceFiles.values()].map(fileTrack).filter(t=>
  canon(t.channel)===artist&&(name===canon(t.title)||name===artist+' '+canon(t.title)))
 if(matches.length===1)return matches[0]
}

function chooseFiles(immediate=false,input=$('audioFiles')){
 input.onchange=()=>{
  const imported=[]
  for(const file of input.files){
   if(!/\.(mp3|wav|m4a|aac|flac|ogg|opus|webm)$/i.test(file.name))continue
   deviceFiles.set(localKey(file),file)
   imported.push(fileTrack(file))
  }
  input.value=''
  if(!imported.length)return notice('Escolha um arquivo de áudio compatível.')
  $('deviceInfo').textContent=deviceFiles.size+' áudio(s) disponíveis nesta aba.'
  for(const item of imported.slice(0,500).reverse())remember(item)
  if(immediate&&imported.length===1)return select(imported[0])
  revision++
  resetSearch('')
  results=imported
  show('results')
  notice('Arquivos disponíveis nesta aba. Use Tocar agora para ouvir.')
  $('heading').scrollIntoView({behavior:'smooth'})
 }
 input.click()
}

function releaseDevice(){
 if(!player?.local)return
 player.destroy()
 player=null
 ready=false
}

function playDevice(track){
 const file=deviceFiles.get(track.id)
 if(player?.destroy)player.destroy()
 player=null
 ready=false
 if(!$('player')){
  const mount=document.createElement('div')
  mount.id='player'
  $('stage').append(mount)
 }
 $('art').hidden=false
 $('stage').classList.add('device')
 $('deviceTitle').textContent=track.title
 $('deviceArtist').textContent=track.channel
 $('seek').disabled=true
 $('elapsed').textContent=$('total').textContent='0:00'
 $('play').innerHTML=icon('play')
 if(!file){
  failed=true
  loading=playing=false
  $('status').textContent='ARQUIVO LOCAL'
  notice('Selecione o arquivo novamente para reproduzir neste navegador.')
  $('notice').append(button('Escolher arquivo','Escolher arquivo',()=>chooseFiles(true)))
  return
 }
 const audio=new Audio()
 const src=URL.createObjectURL(file)
 const active=()=>player===adapter
 const start=()=>audio.play().catch(err=>{
  if(!active()||err.name==='AbortError')return
  if(err.name==='NotAllowedError'){
   loading=false
   notice('Toque em reproduzir para começar.')
  }else audio.onerror()
 })
 const adapter={
  local:true,playVideo:start,pauseVideo:()=>audio.pause(),
  getPlayerState:()=>audio.paused?2:1,
  getDuration:()=>Number.isFinite(audio.duration)?audio.duration:0,
  getCurrentTime:()=>audio.currentTime,
  seekTo:t=>{audio.currentTime=t},
  setVolume:v=>{audio.volume=v/100},getVolume:()=>Math.round(audio.volume*100),
  mute:()=>{audio.muted=true},unMute:()=>{audio.muted=false},isMuted:()=>audio.muted,
  destroy(){
   audio.onplaying=audio.onpause=audio.onended=audio.onerror=null
   audio.pause()
   audio.removeAttribute('src')
   audio.load()
   URL.revokeObjectURL(src)
  }
 }
 player=adapter
 ready=true
 audio.volume=Number($('volume').value)/100
 audio.onplaying=()=>{
  if(!active())return
  loading=failed=false
  playing=true
  $('play').innerHTML=icon('pause')
  $('status').textContent='TOCANDO · ARQUIVO LOCAL'
  track.duration=adapter.getDuration()
  state.history=[track,...state.history.filter(t=>t.id!==track.id)].slice(0,30)
  notice('')
  show(tab)
 }
 audio.onpause=()=>{
  if(!active())return
  playing=false
  $('play').innerHTML=icon('play')
  $('status').textContent='EM PAUSA'
 }
 audio.onended=()=>{
  if(!active())return
  if(repeatMode===2){audio.currentTime=0;start();return}
  if(repeatMode===1)state.queue.push(track)
  if(state.queue.length)nextTrack()
  else $('status').textContent='FINALIZADO'
 }
 audio.onerror=()=>{
  if(!active())return
  failed=true
  playing=loading=false
  $('status').textContent='ERRO NO ARQUIVO'
  notice('O navegador não conseguiu ler este áudio. Escolha outro arquivo.')
  $('notice').append(button('Escolher arquivo','Escolher arquivo',()=>chooseFiles(true)))
 }
 audio.src=src
 start()
}

document.getElementById('deviceBtn').onclick=()=>chooseFiles()
document.getElementById('folderBtn').onclick=()=>chooseFiles(false,$('folderFiles'))

