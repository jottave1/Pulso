const $=id=>document.getElementById(id)
const paths={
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

function wave(){
 const canvas=document.querySelector('canvas')
 const ctx=canvas.getContext('2d')
 canvas.width=1600
 canvas.height=900
 ctx.globalCompositeOperation='lighter'
 for(let j=0;j<120;j++){
  const f=j/120
  ctx.strokeStyle='hsla('+(247+71*f)+',94%,61%,.36)'
  ctx.lineWidth=1.8
  ctx.beginPath()
  for(let x=0;x<=1600;x+=3){
   const t=x/1600
   const y=502+235*Math.sin(7*t-1+f*1.7)+140*Math.sin(14*t+f*3)*t-130*t
   ctx.lineTo(x,y)
  }
  ctx.stroke()
 }
}
wave()

const form=$('search'), input=form.querySelector('input'), list=$('list')
const state=JSON.parse(localStorage.pulso||'{"queue":[],"favorites":[],"history":[]}')
const save=()=>localStorage.pulso=JSON.stringify(state)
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
 tab=key
 list.replaceChildren()
 for(const t of ['queue','favorites','history'])$(t).classList.toggle('active',tab===t)
 $('queue').querySelector('b').textContent=state.queue.length
 saveLike()
 save()
 const tracks=key==='results'?results:state[key]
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
 if(key==='results'){
  const heading=document.createElement('h3')
  heading.textContent='Resultados do YouTube'
  list.append(heading)
 }
 tracks.forEach((track,i)=>{
  const row=document.createElement('div')
  row.className='row'
  const trackBtn=button('Reproduzir '+track.title,'',()=>{
   if(key==='queue')state.queue.splice(i,1)
   select(track)
  })
  trackBtn.className='track'
  const image=new Image()
  image.alt=''
  image.src='https://i.ytimg.com/vi/'+track.id+'/mqdefault.jpg'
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
function select(track){
 current=track
 $('title').textContent=track.title
 $('artist').textContent=track.channel
 notice('')
 show(tab)
 if(player){
  if(ready)player.loadVideoById(track.id)
  return
 }
 if(window.YT?.Player)$('art').hidden=true
 if(!window.YT?.Player){
  notice('Carregando o YouTube…')
  return
 }
 player=new YT.Player('player',{videoId:track.id,playerVars:{playsinline:1,origin:location.origin},events:{
  onReady:e=>{ready=true;notice('');e.target.loadVideoById(current.id)},
  onError:()=>notice('Vídeo indisponível para incorporação. Escolha outro ou avance na fila.'),
  onAutoplayBlocked:()=>notice('Toque em reproduzir no player do YouTube.'),
  onStateChange:e=>{
   $('play').innerHTML=icon(e.data===1?'pause':'play')
   if(e.data===1){
    const info=e.target.getVideoData()
    if(info.video_id!==current.id)return
    current.title=info.title||current.title
    current.channel=info.author||current.channel
    $('title').textContent=current.title
    $('artist').textContent=current.channel
    notice('')
    state.history=[current,...state.history.filter(x=>x.id!==current.id)].slice(0,30)
    show(tab)
   }
   if(e.data===0){
    if($('repeat').getAttribute('aria-pressed')==='true')player.playVideo()
    else if(state.queue.length)nextTrack()
   }
  }
 }})
}
window.onYouTubeIframeAPIReady=()=>{if(current)select(current)}
const script=document.createElement('script')
script.src='https://www.youtube.com/iframe_api'
script.onerror=()=>notice('Falha ao conectar ao YouTube. Confira a internet e recarregue.')
document.head.append(script)

function nextTrack(){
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
$('repeat').onclick=e=>{
 const el=e.currentTarget
 el.setAttribute('aria-pressed',String(el.getAttribute('aria-pressed')!=='true'))
}
for(const t of ['queue','favorites','history'])$(t).onclick=()=>{revision++;notice('');show(t)}
$('begin').onclick=()=>input.focus()
$('help').onclick=()=>document.querySelector('dialog').showModal()
$('close').onclick=()=>document.querySelector('dialog').close()
form.onsubmit=async event=>{
 event.preventDefault()
 const serial=++revision
 const query=input.value.trim()
 if(!query)return input.focus()
 const id=videoId(query)
 if(id){
  input.value=''
  if(current){
   results=[{id,title:'Vídeo do YouTube · '+id,channel:'YouTube'}]
   notice('Use + para adicionar o vídeo à fila ou toque no título para reproduzir.')
   show('results')
   return
  }
  select({id,title:'Vídeo do YouTube',channel:'YouTube'})
  return
 }
 if(/^https?:/i.test(query))return notice('Cole o link de um vídeo individual do YouTube.')
 notice('Buscando…')
 try{
  const res=await fetch('/api/search?q='+encodeURIComponent(query))
  const data=await res.json()
  if(serial!==revision)return
  if(!res.ok)throw Error(data.error)
  notice('')
  results=data
  show('results')
 }catch(err){
  if(serial!==revision)return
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
