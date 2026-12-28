// Visualização da faixa atual e atalhos. A fila continua em state.queue.
const defaultCover='/static/sessions.png'
const drawer=$('drawer')
const rail=$('railTracks')
$('drawerTab').querySelector('svg').style.transform='rotate(180deg)'
$('play').title='Buscar música'
$('search').querySelector('input').addEventListener('focus',()=>toggleDrawer(false))
let returnFocus=null

function toggleDrawer(open,key){
 if(!open&&drawer.hidden)return
 if(open&&drawer.hidden)returnFocus=document.activeElement
 drawer.hidden=$('shade').hidden=!open
 document.body.classList.toggle('panelOpen',open)
 for(const id of ['browse','add','drawerTab'])$(id).setAttribute('aria-expanded',String(open))
 if(open){
  if(key)show(key)
  drawer.scrollTop=0
  $('dismiss').focus({preventScroll:true})
 }else{
  if(tab==='results'){
   cancelProbe()
   $('check').hidden=true
  }
  if(drawer.contains(document.activeElement)&&returnFocus!==input)returnFocus?.focus({preventScroll:true})
 }
}
function focusSearch(){
 toggleDrawer(false)
 input.focus({preventScroll:true})
 input.select()
}
function openLibrary(){
 toggleDrawer(true,tab)
}
function paintRail(){
 const counter=$('drawerTab').firstElementChild
 counter.textContent=state.queue.length
 $('drawerTab').title='Fila · '+state.queue.length
 $('drawerTab').setAttribute('aria-label','Abrir fila com '+state.queue.length+' itens')
 document.body.classList.toggle('started',!!current)
 $('play').title=current?'Reproduzir ou pausar':'Buscar música'
 $('play').setAttribute('aria-label',$('play').title)
 $('title').title=$('title').textContent
 const entries=new Map()
 if(current)entries.set(current.id,current)
 for(const track of [...state.queue,...state.library]){
  if(!entries.has(track.id))entries.set(track.id,track)
  if(entries.size===60)break
 }
 const key=JSON.stringify([current?.id,...[...entries.values()].map(t=>[t.id,t.title])])
 if(rail.dataset.key===key)return
 rail.dataset.key=key
 rail.replaceChildren()
 if(!entries.size){
  const launch=button('Buscar uma música','',focusSearch)
  launch.className='coverShortcut startCover'
  const photo=new Image()
  photo.alt=''
  photo.src=defaultCover
  launch.append(photo)
  rail.append(launch)
 }
 for(const track of entries.values()){
  const active=track.id===current?.id
  const card=button(track.title+' · '+track.channel,'',()=>{
   if(active){
    if(isDeezer(current))return $('stage').scrollIntoView({block:'center',behavior:'smooth'})
    return $('play').click()
   }
   const n=state.queue.findIndex(item=>item.id===track.id)
   if(n>=0)state.queue.splice(n,1)
   select(track)
  })
  card.className='coverShortcut'
  card.setAttribute('aria-current',String(active))
  const image=new Image()
  image.alt=''
  image.src=thumb(track.id)
  image.onerror=()=>{image.onerror=null;image.src=defaultCover}
  card.append(image)
  if(active){
   const signal=document.createElement('span')
   signal.className='signal'
   signal.innerHTML='<i></i><i></i><i></i>'
   card.append(signal)
  }
  rail.append(card)
 }
}

function paintCover(track){
 const frame=$('artwork')
 document.documentElement.style.removeProperty('--tone')
 const src=isDevice(track)||isDeezer(track)?localArtwork:thumb(track.id)
 frame.onerror=()=>{frame.onerror=null;frame.src=defaultCover;document.documentElement.style.removeProperty('--halo')}
 document.documentElement.style.setProperty('--halo','url("'+src+'")')
 frame.src=src
 $('seek').value=0
 $('seek').disabled=true
 $('elapsed').textContent=$('total').textContent='0:00'
 frame.alt='Capa de '+track.title
 if(isDevice(track)||isDeezer(track)){
  document.documentElement.style.setProperty('--tone',isDevice(track)?'#9781c4':'#b497de')
  return
 }
 const picture=new Image()
 picture.crossOrigin='anonymous'
 picture.onload=()=>{
  if(current?.id!==track.id)return
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=24
  const ctx=canvas.getContext('2d')
  ctx.drawImage(picture,0,0,24,24)
  const pixels=ctx.getImageData(0,0,24,24).data
  let sum=0,r=0,g=0,b=0
  for(let i=0;i<pixels.length;i+=4){
   const hi=Math.max(pixels[i],pixels[i+1],pixels[i+2])
   const lo=Math.min(pixels[i],pixels[i+1],pixels[i+2])
   const weight=(hi-lo+1)**2
   if(hi<40)continue
   r+=pixels[i]*weight
   g+=pixels[i+1]*weight
   b+=pixels[i+2]*weight
   sum+=weight
  }
  if(sum)document.documentElement.style.setProperty('--tone',`rgb(${r/sum},${g/sum},${b/sum})`)
 }
 picture.src=src
}
$('drawerTab').onclick=()=>toggleDrawer(drawer.hidden,'queue')
$('browse').onclick=openLibrary
$('add').onclick=()=>toggleDrawer(true,'queue')
$('dismiss').onclick=$('shade').onclick=()=>toggleDrawer(false)
$('focusSearch').onclick=focusSearch
$('search').querySelector('[data-icon]').onclick=focusSearch
document.addEventListener('keydown',e=>{
 if(document.querySelector('dialog').open)return
 if(e.key==='Escape'&&!drawer.hidden){toggleDrawer(false);return}
 if(!drawer.hidden&&e.key==='Tab'){
  const buttons=Array.from(drawer.querySelectorAll('button:not(:disabled),a[href]')).filter(el=>el.getClientRects().length)
  if(e.shiftKey&&document.activeElement===buttons[0]){e.preventDefault();buttons.at(-1).focus()}
  if(!e.shiftKey&&document.activeElement===buttons.at(-1)){e.preventDefault();buttons[0].focus()}
  return
 }
 if(e.target.matches('input,textarea'))return
 if(e.key==='/'){e.preventDefault();focusSearch()}
 if(e.code==='Space'&&e.target===document.body){e.preventDefault();$('play').click()}
})

function updateRanges(){
 for(const id of ['volume','seek']){
  const slider=$(id)
  const value=100*Number(slider.value)/(Number(slider.max)||1)+'%'
  if(slider.style.getPropertyValue('--fill')!==value)slider.style.setProperty('--fill',value)
 }
 document.body.classList.toggle('playing',playing)
}
for(const id of ['seek','volume'])$(id).addEventListener('input',updateRanges)
setInterval(updateRanges,350)
updateRanges()
show('queue')
