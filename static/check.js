const rejected=new Map()
const approved=new Map()
let cancelProbe=()=>{}
function blockVideo(id){
 rejected.set(id,Date.now()+15*60*1000)
 approved.delete(id)
 results=results.filter(item=>item.id!==id)
 if(tab==='results')covers()
}

// A preparação consulta o player oficial sem chamar playVideo ou carregar a mídia.
async function screenTracks(candidates,serial){
 cancelProbe()
 const panel=$('check')
 const progress=$('progressText')
 const container=$('preview')
 const active=()=>serial===revision&&tab==='results'
 let probe,finish,stopped=false
 let unavailable=0
 const stop=()=>{
  if(stopped)return
  stopped=true
  finish?.('cancel')
  probe?.destroy?.()
  container.replaceChildren()
  panel.hidden=true
  if(cancelProbe===stop)cancelProbe=()=>{}
 }
 cancelProbe=stop
 panel.hidden=false
 const waitFor=(ms,run)=>new Promise(resolve=>{
  const timer=setTimeout(()=>finish('timeout'),ms)
  finish=value=>{
   clearTimeout(timer)
   finish=null
   resolve(value)
  }
  run()
 })
 try{
  const pending=[]
  for(const item of candidates){
   if(rejected.get(item.id)>Date.now())continue
   if(approved.get(item.id)>Date.now())results.push(item)
   else pending.push(item)
  }
  covers()
  if(pending.length){
   progress.textContent='Conectando ao player do YouTube…'
   if(!window.YT?.Player){
    const start=Date.now()
    while(active()&&navigator.onLine&&!window.YT?.Player&&Date.now()-start<7000){
     await new Promise(resolve=>setTimeout(resolve,100))
    }
   }
   if(!active())return
   if(!window.YT?.Player||!navigator.onLine)throw Error('Não foi possível conectar ao player para verificar os vídeos.')
   const mount=document.createElement('div')
   container.append(mount)
   let target=''
   const readyState=await waitFor(8000,()=>{
    probe=new YT.Player(mount,{width:'100%',height:'100%',playerVars:{origin:location.origin,autoplay:0,playsinline:1},events:{
     onReady:()=>finish?.('ready'),
     onError:event=>finish?.(event.data),
     onStateChange:event=>{
      if(event.data===5&&event.target.getVideoData().video_id===target)finish?.('ok')
     }
    }})
   })
   if(!active())return
   if(readyState!=='ready')throw Error('O player não respondeu. Confira a conexão e tente novamente.')
   for(const [index,track] of pending.entries()){
    if(!active())return
    if(!navigator.onLine)throw Error('Sem internet para verificar os vídeos.')
    progress.textContent=`Verificando ${index+1} de ${pending.length} · ${results.length} disponíveis`
    target=track.id
    const outcome=await waitFor(4500,()=>probe.cueVideoById(track.id))
    if(!active())return
    if(outcome==='ok'){
     approved.set(track.id,Date.now()+300000)
     track.duration=probe.getDuration()||track.duration
     results.push(track)
     covers()
    }else if([2,100,101,150].includes(outcome)){
     blockVideo(track.id)
    }else if(outcome===153){
     throw Error('O YouTube não identificou o Pulso. Abra o app pelo Iniciar.bat.')
    }else{
     unavailable++
     if(outcome==='timeout')break
    }
   }
  }
  if(!active())return
  if(unavailable)notice('Alguns vídeos não puderam ser verificados. Tente novamente.')
  else if(!results.length)notice(candidates.length?'O YouTube não liberou nenhuma destas versões para o player. Tente outro título ou artista.':'Nenhum resultado. Tente o título original ou acrescente o artista.')
  else notice('')
 }finally{stop()}
}

