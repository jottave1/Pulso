const $=id=>document.getElementById(id)
const paths={
 restart:'M3 4v6h6M3 10a9 9 0 1 1 1 7',
 import:'M12 3v12m-5-5 5 5 5-5M3 16v5h18v-5',
 export:'M12 15V3m-5 5 5-5 5 5M3 16v5h18v-5',
 sound:'M3 9h4l5-4v14l-5-4H3ZM16 8q4 4 0 8M19 5q7 7 0 14',
 muted:'M3 9h4l5-4v14l-5-4H3ZM16 10l5 5m0-5-5 5',
 search:'M17 17l5 5 M19 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
 heart:'M12 21 3 12C-3 4 7-1 12 6 17-1 27 4 21 12Z',
 play:'M6 3v18l15-9Z',pause:'M6 4h3v16H6zM15 4h3v16h-3z',
 prev:'M19 4v16L6 12ZM4 4v16H3V4Z',next:'M5 4v16l13-8ZM20 4v16h1V4Z',
 repeat:'M17 2l4 4-4 4M21 6H8a5 5 0 0 0-5 5M7 22l-4-4 4-4M3 18h13a5 5 0 0 0 5-5',
 shuffle:'M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3',
 music:'M3 5h10M3 10h8M3 15h5M16 18V6l5 2M16 18a3 2.5 0 1 1-6 0 3 2.5 0 1 1 6 0'
}
const icon=name=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[name]+'"/></svg>'
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon))

const form=$('search'), input=form.querySelector('input'), list=$('list')

const valid=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{11}$/.test(id)
function normalize(raw){
 if(!(valid(raw?.id)||isDeezer(raw)||typeof raw?.id==='string'&&/^local:[0-9]+:[0-9]+:.{1,320}$/.test(raw.id))||typeof raw.title!=='string'||typeof raw.channel!=='string')throw Error('Faixa inválida.')
 return {id:raw.id,title:raw.title.slice(0,250),channel:raw.channel.slice(0,150),duration:typeof raw.duration==='number'?raw.duration:0}
}
function read(data){
 const out={}
 for(const key of ['queue','favorites','history','library']){
  const values=data[key]??[]
  if(!Array.isArray(values)||values.length>2000)throw Error('Lista inválida.')
  out[key]=values.map(normalize)
 }
 out.history=out.history.slice(0,30)
 return out
}
let state
try{state=read(JSON.parse(localStorage.pulso||'{}'))}catch{state=read({})}
const save=()=>{
 try{localStorage.pulso=JSON.stringify(state)}
 catch{notice('Espaço insuficiente. Exporte a biblioteca para guardar suas listas.')}
}
let tab='queue',results=[],current=null,player,ready=false,revision=0
const notice=msg=>$('notice').textContent=msg
function videoId(value){
 try{
  const url=new URL(value)
  const host=url.hostname.replace(/^(www|m|music)\./,'')
  const id=host==='youtu.be'?url.pathname.slice(1):host==='youtube.com'?
   (url.searchParams.get('v')||url.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1]):''
  return /^[\w-]{11}$/.test(id)?id:null
 }catch{return null}
}
function button(label,text,run){
 const el=document.createElement('button')
 el.setAttribute('aria-label',label)
 el.title=label
 el.textContent=text
 el.onclick=run
 return el
}
function saveLike(){
 const liked=current&&state.favorites.some(x=>x.id===current.id)
 $('like').disabled=!current
 $('like').setAttribute('aria-pressed',String(Boolean(liked)))
 $('like').querySelector('svg').style.fill=liked?'currentColor':'none'
}
function show(key){
 if(key!=='results')cancelProbe()
 tab=key
 list.replaceChildren()
 for(const t of ['queue','favorites','history'])$(t).classList.toggle('active',tab===t)
 $('queue').querySelector('b').textContent=state.queue.length
 saveLike()
 save()
 covers()
 const tracks=key==='results'?results:state[key]
 if(key==='results'){
  list.append(button('Voltar para fila','Voltar para fila',()=>show('queue')))
  return
 }
 if(!tracks.length){
  const empty=document.createElement('div')
  empty.className='empty'
  const [title,body]={
   queue:['Sua fila está vazia','Busque uma música ou cole um link do YouTube para começar.'],
   favorites:['Seus favoritos','Toque no coração ao lado do título para guardar uma música aqui.'],
   history:['Nada por aqui ainda','Os últimos vídeos reproduzidos aparecem aqui.'],
   results:['Nenhum resultado','Experimente outro nome ou cole o link de um vídeo.']
  }[key]
  empty.innerHTML='<div>'+icon('music')+'</div><h3>'+title+'</h3><p>'+body+'</p>'
  empty.append(button('Buscar música','Buscar música →',()=>input.focus()))
  list.append(empty)
  return
 }
 tracks.forEach((track,i)=>{
  const row=document.createElement('div')
  row.className='row'
  const trackBtn=button('Reproduzir '+track.title,'',()=>{
   if(!navigator.onLine&&!isDevice(track))return issue('offline')
   if(key==='queue')state.queue.splice(i,1)
   select(track)
  })
  trackBtn.className='track'
  const image=new Image()
  image.alt=''
  image.src=thumb(track.id)
  const label=document.createElement('span')
  label.textContent=track.title
  trackBtn.append(image,label)
  row.append(trackBtn)
  if(key==='queue'&&i>0)row.append(button('Mover para cima','↑',()=>{
   tracks.splice(i,1)
   tracks.splice(i-1,0,track)
   show(tab)
  }))
  if(key!=='queue')row.append(button('Adicionar à fila','+',()=>{
   state.queue.push(track)
   show('queue')
  }))
  if(key!=='results')row.append(button('Remover','×',()=>{
   tracks.splice(i,1)
   show(tab)
  }))
  list.append(row)
 })
}

let repeatMode=0,failed=false,playing=false,dragging=false,loading=false
const clock=seconds=>Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0')
const thumb=id=>isDevice({id})||isDeezer({id})?localArtwork:'https://i.ytimg.com/vi/'+id+'/mqdefault.jpg'
function remember(track){
 state.library=[track,...state.library.filter(t=>t.id!==track.id)].slice(0,500)
}
function tint(track){
 if(isDevice(track)||isDeezer(track))return document.documentElement.style.removeProperty('--tone')
 const img=new Image()
 img.crossOrigin='anonymous'
 img.onload=()=>{
  if(current?.id!==track.id)return
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=12
  const ctx=canvas.getContext('2d')
  ctx.drawImage(img,0,0,12,12)
  const pixels=ctx.getImageData(0,0,12,12).data
  let r=0,g=0,b=0
  for(let i=0;i<pixels.length;i+=4){
   r+=pixels[i];g+=pixels[i+1];b+=pixels[i+2]
  }
  document.documentElement.style.setProperty('--tone',`rgb(${r/144},${g/144},${b/144})`)
 }
 img.src=thumb(track.id)
}
function fly(img,target){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const from=img.getBoundingClientRect(),to=target.getBoundingClientRect()
 const clone=img.cloneNode()
 Object.assign(clone.style,{position:'fixed',left:from.left+'px',top:from.top+'px',width:from.width+'px',borderRadius:'16px',pointerEvents:'none',zIndex:5})
 document.body.append(clone)
 const dx=to.x+to.width/2-from.x-from.width/2,dy=to.y+to.height/2-from.y-from.height/2
 clone.animate([{transform:'scale(1)'},{transform:`translate(${dx}px,${dy}px) scale(.16)`,opacity:0}],{duration:520,easing:'ease-in-out'}).onfinish=()=>clone.remove()
}
function addTrack(track,img){
 const enqueue=(!navigator.onLine&&!isDevice(track))||current&&!failed&&(playing||loading||state.queue.length)
 if(img)fly(img,enqueue?$('queue'):$('stage'))
 remember(track)
 if(enqueue){
  state.queue.push(track)
  show('queue')
  notice('Adicionado à fila: '+track.title)
 }else select(track)
}
function covers(){
 const box=$('covers')
 box.replaceChildren()
 $('heading').textContent=tab==='results'?'Resultados da busca':'Minha biblioteca'
 const items=tab==='results'?results:state.library
 if(tab==='results'&&externalTracks.size&&!items.length)outsideResults(box)
 if(!items.length && !(tab==='results'&&(!$('check').hidden||externalTracks.size))){
  const empty=document.createElement('div')
  empty.className='placeholder'
  if(tab==='results'&&emptyQuery){
   empty.className='moreVersions'
   const caption=document.createElement('p')
   caption.textContent='Nenhuma vers\u00e3o liberada no Pulso. Buscar no YouTube:'
   empty.append(caption)
   for(const label of ['Com letra','Ao vivo','Ac\u00fastica']){
    const link=document.createElement('a')
    link.href='https://www.youtube.com/results?search_query='+encodeURIComponent(emptyQuery+' '+label)
    link.target='_blank'
    link.rel='noopener'
    link.textContent=label+' \u2197'
    empty.append(link)
   }
  }else{
  empty.append(button('Adicionar música','+',()=>input.focus()),tab==='results'?'Nenhum resultado. Tente outra busca.':'As músicas que você adicionar aparecem aqui.')
  }
  box.append(empty)
 }
 for(const track of items){
  const el=document.createElement('article')
  el.className='tile'
  const img=new Image()
  img.src=thumb(track.id)
  img.alt=''
  const title=document.createElement('span')
  title.textContent=track.title
  const meta=document.createElement('p')
  meta.textContent=(isDeezer(track)?'Deezer · ':'')+track.channel+(track.duration?' · '+clock(track.duration):'')
  const cover=button('Adicionar '+track.title,'',()=>addTrack(track,img))
  cover.append(img,title,meta)
  const now=button('Tocar agora','',()=>select(track))
  now.innerHTML=icon('play')
  now.title='Tocar agora'
  const plus=button('Adicionar ao fim da fila','+',()=>{
   fly(img,$('queue'))
   remember(track)
   state.queue.push(track)
   show('queue')
  })
  plus.className='plus'
  el.append(cover,now,plus)
  if(tab==='results')now.append('Tocar agora')
  const index=state.queue.findIndex(x=>x.id===track.id)
  if(index>=0){
   const badge=document.createElement('b')
   badge.className='count'
   badge.textContent='#'+(index+1)
   el.append(badge)
  }
  box.append(el)
 }
 if(tab==='results'&&items.length&&externalTracks.size&&$('check').hidden)outsideResults(box)
}
function issue(code){
 failed=true
 loading=false
 playing=false
 $('play').innerHTML=icon('play')
 $('status').textContent='REPRODUÇÃO INTERROMPIDA'
 const reasons={
  2:'Link inválido. Cole o endereço de um vídeo individual.',
  5:'Erro do player HTML5. Tente novamente em outro navegador.',
  100:'O vídeo foi removido ou é privado.',
  101:'O canal não permite reproduzir este vídeo em outros sites.',
  150:'O canal não permite reproduzir este vídeo em outros sites.',
  153:'O YouTube não identificou o site. Abra o Pulso pelo Iniciar.bat e confira o bloqueio de referência do navegador.',
  offline:'Sem internet. Sua fila foi mantida.',
  network:'Falha ao carregar o player. Confira a conexão e as permissões do navegador.'
 }
 notice((reasons[code]||'O YouTube não conseguiu reproduzir este vídeo.')+' ')
 if(!current||isDevice(current)||isDeezer(current))return
 const link=youtubeLink(current.id,'Abrir no YouTube')
 const retry=button('Tentar novamente','Tentar novamente',()=>{
  if(player?.destroy)player.destroy()
  player=null
  ready=false
  if(!$('player')){
   const mount=document.createElement('div')
   mount.id='player'
   $('stage').append(mount)
  }
  select(current)
  if(!window.YT?.Player)loadScript()
 })
 $('notice').append(link,retry,button('Escolher áudio local','Escolher áudio local',()=>chooseFiles(true)))
 if([101,150].includes(code)){
  const alternative=results.find(t=>t.id!==current.id&&approved.get(t.id)>Date.now())
  if(alternative&&searchTerm&&[...externalTracks.values()].some(t=>t.id===current.id)){
   $('notice').append(button('Testar outra versão','Testar outra versão',()=>select(alternative)))
  }
 }
 if(state.queue.length)$('notice').append(button('Próxima','Próxima',nextTrack))
}
let skipTimer
function scheduleNext(track,serial){
 clearTimeout(skipTimer)
 if(!state.queue.length||!navigator.onLine)return
 notice('Faixa indisponível. Avançando para a próxima da fila…')
 $('notice').append(button('Parar avanço','Parar avanço',()=>{
  clearTimeout(skipTimer)
  notice('Avanço cancelado.')
 }))
 skipTimer=setTimeout(()=>{
  if(revision!==serial||current!==track||!failed||!state.queue.length)return
  nextTrack()
 },1200)
}
function select(track){
 clearTimeout(skipTimer)
 removeWidget()
 if(!isDevice(track)){
  releaseDevice()
  $('stage').classList.remove('device')
 }
 if(tab==='results')$('stage').scrollIntoView({block:'center',behavior:'smooth'})
 revision++
 current=track
 failed=false
 loading=true
 remember(track)
 tint(track)
 $('status').textContent='CARREGANDO'
 $('title').textContent=track.title
 $('artist').textContent=track.channel
 notice('')
 show(tab==='results'?'queue':tab)
 if(isDevice(track))return playDevice(track)
 if(isDeezer(track))return mountWidget(track)
 if(!navigator.onLine)return issue('offline')
 if(player){
  if(ready)player.loadVideoById(track.id)
  return
 }
 if(!window.YT?.Player){
  notice('Carregando o YouTube…')
  setTimeout(()=>{if(current===track&&!player)issue('network')},10000)
  return
 }
 $('art').hidden=true
 const frame=document.createElement('iframe')
 frame.id='player'
 frame.title='YouTube'
 frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen'
 frame.referrerPolicy='strict-origin-when-cross-origin'
 frame.src='https://www.youtube.com/embed/'+track.id+'?'+new URLSearchParams({enablejsapi:1,playsinline:1,autoplay:1,origin:location.origin})
 $('player').replaceWith(frame)
 player=new YT.Player('player',{events:{
  onReady:e=>{
   if(player!==e.target)return
   ready=true
   e.target.setVolume(Number($('volume').value))
   if(current.id!==track.id)e.target.loadVideoById(current.id)
  },
  onError:e=>{
   if(player!==e.target||isDevice(current))return
   if([100,101,150].includes(e.data)){
    const match=sameRecording(current)
    if(match){
     blockVideo(current.id,null,e.data)
     return select(match)
    }
   }
   if([2,100,101,150].includes(e.data))blockVideo(current.id,[101,150].includes(e.data)?current:null,e.data)
   issue(e.data)
   if([100,101,150].includes(e.data)){
    const blocked=current,serial=revision
    switchOnline(blocked,serial).finally(()=>{
     if(serial===revision&&current===blocked&&failed)scheduleNext(blocked,serial)
    })
   }
  },
  onAutoplayBlocked:e=>{if(e.target!==player)return;loading=false;notice('Toque em reproduzir no player do YouTube.')},
  onStateChange:e=>{
   if(player!==e.target)return
   playing=e.data===1
   $('play').innerHTML=icon(playing?'pause':'play')
   if(e.data===2)$('status').textContent='EM PAUSA'
   if(playing){
    loading=false
    failed=false
    $('status').textContent='TOCANDO AGORA'
    const info=e.target.getVideoData()
    if(info.video_id!==current.id)return
    current.title=info.title||current.title
    current.channel=info.author||current.channel
    current.duration=e.target.getDuration()
    $('title').textContent=current.title
    $('artist').textContent=current.channel
    notice('')
    state.history=[current,...state.history.filter(x=>x.id!==current.id)].slice(0,30)
    show(tab)
   }
   if(e.data===0){
    if(!navigator.onLine&&!isDevice(state.queue[0]))return issue('offline')
    if(repeatMode===2){player.seekTo(0,true);player.playVideo();return}
    if(repeatMode===1)state.queue.push(current)
    if(state.queue.length)nextTrack()
    else $('status').textContent='FINALIZADO'
   }
  }
 }})
}
window.onYouTubeIframeAPIReady=()=>{if(current&&!isDeezer(current)&&!player&&navigator.onLine)select(current)}
function loadScript(){
 const script=document.createElement('script')
 script.src='https://www.youtube.com/iframe_api'
 script.onerror=()=>{if(current&&!isDeezer(current)&&!isDevice(current))issue('network')}
 document.head.append(script)
}
if(navigator.onLine)loadScript()
else issue('offline')
window.onoffline=()=>{if(isDeezer(current))notice('Sem internet para o Deezer.');else if(!isDevice(current))issue('offline')}
window.ononline=()=>{
 if(!window.YT?.Player)loadScript()
 notice('Conexão restabelecida. Toque em reproduzir.')
}

function nextTrack(){
 if(!navigator.onLine&&!isDevice(state.queue[0]))return issue('offline')
 if(!state.queue.length)return notice('Adicione uma música à fila.')
 select(state.queue.shift())
}
$('next').onclick=nextTrack
$('prev').onclick=()=>{
 const previous=state.history.find(track=>track.id!==current?.id)
 if(previous)select(previous)
 else if(ready)player.seekTo(0,true)
 else notice('Nenhuma faixa anterior.')
}
$('play').onclick=()=>{
 if(!current)return state.queue.length?nextTrack():input.focus()
 if(isDeezer(current))return select(current)
 if(failed&&isDevice(current))return chooseFiles(true)
 if(failed)return $('notice').querySelector('button')?.click()
 if(ready)player.getPlayerState()===1?player.pauseVideo():player.playVideo()
}
$('like').onclick=()=>{
 const idx=state.favorites.findIndex(t=>t.id===current.id)
 if(idx<0)state.favorites.unshift(current)
 else state.favorites.splice(idx,1)
 show(tab)
}
$('shuffle').onclick=()=>{
 for(let i=state.queue.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[state.queue[i],state.queue[j]]=[state.queue[j],state.queue[i]]
 }
 show('queue')
}

$('repeat').onclick=()=>{
 repeatMode=(repeatMode+1)%3
 const description=['Repetição desligada','Repetir fila','Repetir faixa'][repeatMode]
 $('repeat').dataset.mode=repeatMode
 $('repeat').title=description
 $('repeat').setAttribute('aria-label',description)
 $('repeat').setAttribute('aria-pressed',String(repeatMode>0))
 notice(description)
}
$('restart').onclick=()=>{if(ready)player.seekTo(0,true)}
$('volume').oninput=e=>{
 if(!ready)return
 player.unMute()
 player.setVolume(Number(e.target.value))
}
$('mute').onclick=()=>{
 if(!ready)return notice('Escolha um vídeo para ajustar o som.')
 if(player.isMuted())player.unMute()
 else player.mute()
}
$('seek').oninput=e=>{
 dragging=true
 $('elapsed').textContent=clock(Number(e.target.value))
}
$('seek').onchange=e=>{
 if(ready)player.seekTo(Number(e.target.value),true)
 dragging=false
}
setInterval(()=>{
 if(!ready||dragging||failed)return
 const duration=player.getDuration()||0
 const elapsed=player.getCurrentTime()||0
 $('total').textContent=clock(duration)
 $('elapsed').textContent=clock(elapsed)
 $('seek').disabled=!duration
 $('seek').max=duration||1
 $('seek').value=elapsed
 $('volume').value=player.getVolume()
 $('mute').innerHTML=icon(player.isMuted()||!player.getVolume()?'muted':'sound')
},500)
$('export').onclick=()=>{
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}))
 link.download='pulso.json'
 link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
$('import').onclick=()=>$('file').click()
$('file').onchange=async e=>{
 const file=e.target.files[0]
 if(!file)return
 try{
  if(file.size>5000000)throw Error()
  const data=JSON.parse(await file.text())
  if(!Array.isArray(data.queue)||!Array.isArray(data.favorites))throw Error()
  const imported=read(data)
  if(confirm('Substituir suas listas pelas do arquivo?')){
   state=imported
   show('queue')
   notice('Biblioteca importada.')
  }
 }catch{notice('Arquivo inválido. Selecione um JSON exportado pelo Pulso.')}
 e.target.value=''
}
for(const t of ['queue','favorites','history'])$(t).onclick=()=>{revision++;notice('');show(t)}
$('begin').onclick=()=>input.focus()
$('help').onclick=()=>document.querySelector('dialog').showModal()
$('close').onclick=()=>document.querySelector('dialog').close()
form.onsubmit=async event=>{
 event.preventDefault()
 cancelProbe()
 clearTimeout(skipTimer)
 const serial=++revision
 const query=input.value.trim()
 if(!query)return input.focus()
 const id=videoId(query)
 if(id){
  resetSearch('')
  input.value=''
  const track={id,title:'Vídeo do YouTube · '+id,channel:'YouTube'}
  addTrack(track)
  try{
   const response=await fetch('/api/info?id='+id)
   if(!response.ok)return
   const info=await response.json()
   for(const arr of Object.values(state)){
    for(const saved of arr)if(saved.id===id)Object.assign(saved,info)
   }
   if(current?.id===id){
    Object.assign(current,info)
    $('title').textContent=info.title
    $('artist').textContent=info.channel
   }
   show(tab)
  }catch{}
  return
 }
 if(/^https?:/i.test(query))return notice('Cole o link de um vídeo individual do YouTube.')
 resetSearch(query)
 if(tab==='results'){
  show('queue')
 }
 const files=deviceMatches(query)
 if(files.length){
  results=files
  $('check').hidden=true
  show('results')
  notice('Resultados deste dispositivo.')
  $('heading').scrollIntoView({block:'start',behavior:'smooth'})
  return
 }
 notice('Buscando…')
 try{
  const res=await fetch('/api/search?q='+encodeURIComponent(query))
  const data=await res.json()
  if(serial!==revision)return
  notice('')
  const clean=text=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
  const words=clean(query).split(/\s+/)
  const local=state.library.filter(t=>!isDevice(t)&&!isDeezer(t)&&words.every(w=>clean(t.title+' '+t.channel).includes(w)))
  if(!res.ok&&!local.length){
   $('check').hidden=true
   show('results')
   return onlineAlternative(query,serial)
  }
  const unique=new Map()
  for(const track of [...local,...(res.ok?data.map(normalize):[])])if(!unique.has(track.id))unique.set(track.id,track)
  results=[]
  $('check').hidden=false
  show('results')
  $('heading').scrollIntoView({block:'start',behavior:'smooth'})
  await searchVersions(query,[...unique.values()],serial)
  if(serial===revision&&tab==='results'){
   covers()
   if(!results.length)await onlineAlternative(query,serial)
  }
 }catch(err){
  if(serial!==revision)return
  $('check').hidden=true
  if(tab==='results')covers()
  if(navigator.onLine&&!results.length){
   show('results')
   return onlineAlternative(query,serial)
  }
  notice(err.message+' ')
  const link=document.createElement('a')
  link.href='https://www.youtube.com/results?search_query='+encodeURIComponent(query)
  link.target='_blank'
  link.rel='noopener'
  link.textContent='Pesquisar no YouTube ↗'
  $('notice').append(link)
 }
}
show('queue')

if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>notice('Modo offline indisponível neste navegador.'))
