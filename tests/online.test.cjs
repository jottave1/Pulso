const test = require('node:test')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const path = require('node:path')
const fs = require('node:fs')

const song={id:'deezer:1234',title:'Faixa',channel:'Artista'}
function fixture(){
 const selected=[]
 const env={
  navigator:{onLine:true}, tab:'results',revision:1,externalTracks:new Map(),
  normalize:track=>track,notice:()=>{},covers:()=>{},playing:false,loading:false,
  failed:true,current:null,select:track=>selected.push(track),
  fetch:async()=>({ok:true,json:async()=>[song]})
 }
 vm.createContext(env)
 for(const name of ['check','online']){
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../static/'+name+'.js'),'utf8'),env)
 }
 return {env,selected}
}

test('Troca sem clique com título e artista inequívocos',async()=>{
 const {env,selected}=fixture()
 await env.onlineAlternative('Faixa Artista',1)
 assert.equal(selected[0].id,song.id)
})

test('Não decide só pelo título quando existem artistas diferentes',()=>{
 const {env}=fixture()
 const another={...song,id:'deezer:456',channel:'Banda'}
 assert.equal(env.bestMatch([song,another],'Faixa',[song,another]),null)
 assert.equal(env.bestMatch([song,another],'Faixa Banda',[]),another)
 assert.equal(env.bestMatch([{...song,title:'Faixa (Remix)'}],'Faixa Artista',[]),null)
})

test('O erro do player usa o título do vídeo e não troca um pedido mais recente',async()=>{
 const {env,selected}=fixture()
 const video={title:'Artista - Faixa (Official Music Video)',channel:'Artista',id:'abcdefghijk'}
 env.current=video
 await env.switchOnline(video,1)
 assert.equal(selected[0].id,song.id)
 env.fetch=async()=>{env.revision++;return {ok:true,json:async()=>[song]}}
 await env.switchOnline(video,1)
 assert.equal(selected.length,1)
})

test('Não interrompe a reprodução atual durante uma pesquisa',async()=>{
 const {env,selected}=fixture()
 env.playing=true
 await env.onlineAlternative('Faixa Artista',1)
 assert.equal(selected.length,0)
 assert.equal(env.results[0].id,song.id)
})
