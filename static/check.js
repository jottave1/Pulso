const rejected=new Map()
const rejectedReason=new Map()
const approved=new Map()
let cancelProbe=()=>{}
let emptyQuery=''
const externalTracks=new Map()
let searchTerm=''

function resetSearch(query){
 emptyQuery=''
 searchTerm=query
 externalTracks.clear()
 results=[]
}

function youtubeLink(id,label){
 const a=document.createElement('a')
 a.href='https://www.youtube.com/watch?v='+id
 a.target='_blank'
 a.rel='noopener'
 a.textContent=label+' \u2197'
 return a
}

function outsideResults(box){
 if(!externalTracks.size)return
 const group=document.createElement('div')
 group.className='outside'
 const title=document.createElement('h3')
 title.textContent='Abrir no YouTube'
 const description=document.createElement('p')
 description.textContent='O player incorporado recusou estas versões. Os links abrem o vídeo original em outra aba.'
 group.append(title,description)
 group.append(button('Tocar arquivo do dispositivo','Tocar arquivo do dispositivo',()=>chooseFiles(true)))
 for(const track of externalTracks.values()){
  const link=youtubeLink(track.id,'Assistir no YouTube')
  const name=document.createElement('strong')
  name.textContent=track.title
  const artist=document.createElement('span')
  artist.textContent=track.channel
  const text=document.createElement('div')
  text.append(name,artist)
  const img=new Image()
  img.alt=''
  img.src=thumb(track.id)
  link.prepend(img,text)
  group.append(link)
 }
 box.append(group)
}

function blockVideo(id,track,code){
 rejectedReason.set(id,code)
 if(track&&searchTerm&&results.some(t=>t.id===id))externalTracks.set(id,track)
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
     if([101,150].includes(outcome))externalTracks.set(track.id,track)
     blockVideo(track.id,null,outcome)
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
  return unavailable===0
 }finally{stop()}
}


const versionPattern=/\b(lyrics?|lyric video|letra|ao vivo|live(?: at| in| version| performance)?|acoustic|acustic[oa]|unplugged)\b/
const fold=text=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
const tokens=text=>fold(text).match(/[\p{L}\p{N}]+/gu)||[]

function relatedVersion(track,query,originals){
 const name=tokens(track.title).join(' ')
 const phrase=tokens(query).join(' ')
 if(phrase&&originals.some(o=>tokens(o.title).join(' ')===phrase)&&
    !name.startsWith(phrase+' ')&&name!==phrase&&!versionPattern.test(name)&&
    name!==tokens(track.channel).join(' ')+' '+phrase)return false
 const text=new Set(tokens(track.title+' '+track.channel))
 const requested=tokens(query)
 if(!requested.length)return false
 if(requested.every(word=>text.has(word)))return true
 // Se o título veio traduzido, preserve o artista que o usuário especificou.
 return originals.some(original=>{
  const title=tokens(original.title)
  const artist=tokens(original.channel).filter(word=>requested.includes(word))
  return title.length>0&&artist.length>0&&[...title,...artist].every(word=>text.has(word))
 })
}

async function searchVersions(query,candidates,serial){
 const active=()=>serial===revision&&tab==='results'
 emptyQuery=''
 const checked=new Set()
 const explicit=versionPattern.test(fold(query))
 const extra=track=>!explicit&&versionPattern.test(fold(track.title))
 const title=tokens(query).join(' ')
 if(title&&candidates.some(t=>tokens(t.title).join(' ')===title)){
  candidates=candidates.filter(t=>{
   const name=tokens(t.title).join(' ')
   const artist=tokens(t.channel).join(' ')
   return name===title||name.startsWith(title+' ')||name===artist+' '+title||
    (versionPattern.test(name)&&name.includes(title))
  })
 }
 const primary=candidates.filter(track=>!extra(track))
 const alternatives=candidates.filter(extra)
 const verify=async(batch,label)=>{
  const fresh=[]
  for(const track of batch){
   if(checked.has(track.id))continue
   if(rejected.get(track.id)>Date.now()){
    if(rejectedReason.get(track.id)===150||rejectedReason.get(track.id)===101)externalTracks.set(track.id,track)
    continue
   }
   checked.add(track.id)
   fresh.push(track)
   if(fresh.length===10)break
  }
  if(!fresh.length)return true
  notice(label)
  return screenTracks(fresh,serial)
 }
 const done=await verify(primary,'Verificando a busca…')
 if(!active()||!done||results.length)return
 if(alternatives.length){
  const checkedExtras=await verify(alternatives,'Verificando outras versões…')
  if(!active()||!checkedExtras)return
  if(results.length){
   notice('Encontrei outra versão disponível.')
   return
  }
 }
 if(!navigator.onLine)return notice('Sem internet para buscar outras versões.')
 notice('Procurando versões com letra, ao vivo ou acústicas…')
 $('check').hidden=false
 $('progressText').textContent='Consultando outras versões…'
 const params=new URLSearchParams({q:query,versions:'1'})
 // Use o nome da obra quando a busca original também traz o artista.
 const seed=primary.find(t=>{
  const words=tokens(query)
  const name=tokens(t.title)
  return name.join(' ').length>2&&name.length<words.length&&
   name.every(word=>words.includes(word))&&tokens(t.channel).some(word=>words.includes(word))
 })
 if(seed&&seed.title.length<=150)params.set('title',seed.title)
 const response=await fetch('/api/search?'+params)
 if(!active())return
 $('check').hidden=true
 const data=await response.json()
 if(!active())return
 if(!response.ok){
  emptyQuery=query
  throw Error(data.error)
 }
 const variants=data.map(normalize).filter(t=>relatedVersion(t,query,primary))
 variants.sort((a,b)=>Number(extra(b))-Number(extra(a)))
 const complete=await verify(variants,'Conferindo versões alternativas no player…')
 if(!active()||!complete)return
 if(!results.length)emptyQuery=query
 if(!results.length&&externalTracks.size)return notice('O YouTube restringiu a reprodução incorporada. Escolha uma versão para abrir no YouTube.')
 notice(results.length?'Encontrei outras versões disponíveis.':'Nenhuma versão disponível no player. Tente incluir o artista ou colar outro link.')
}
