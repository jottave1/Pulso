const assert = require('node:assert/strict')
const test = require('node:test')
const fs = require('node:fs')
const vm = require('node:vm')
const path = require('node:path')

const track = (title, id) => ({id, title, channel:'Artista'})
const original = track('Teste','aaaaaaaaaaa')
const live = track('Teste (Ao vivo)','bbbbbbbbbbb')
const lyrics = track('Teste com letra','ccccccccccc')
const acoustic = track('Teste acústico','ddddddddddd')
const other = track('Outro título','eeeeeeeeeee')

function fixture(allowed, catalog=[]){
 const requests=[], checks=[], results=[]
 const env={
  URLSearchParams, navigator:{onLine:true},tab:'results',revision:1,results,
  $:()=>({}),notice:()=>{},normalize:t=>t,
  fetch:async url=>{
   requests.push(url)
   return {ok:true,json:async()=>catalog}
  }
 }
 vm.createContext(env)
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../static/check.js'),'utf8'),env)
 env.screenTracks=async tracks=>{
  checks.push(tracks.map(t=>t.id))
  results.push(...tracks.filter(t=>allowed.includes(t.id)))
  return true
 }
 return {env,checks,requests,results}
}

test('Uma versão original aprovada evita a segunda busca',async()=>{
 const f=fixture([original.id])
 await f.env.searchVersions('Teste',[original,live],1)
 assert.equal(f.requests.length,0)
 assert.equal(f.checks.length,1)
})

test('Tenta a versão ao vivo já conhecida antes de consultar de novo',async()=>{
 const f=fixture([live.id])
 await f.env.searchVersions('Teste Artista',[original,live],1)
 assert.equal(f.requests.length,0)
 assert.equal(f.results[0],live)
})

test('Não repete bloqueados, não mistura artista e encerra em uma consulta extra',async()=>{
 const f=fixture([lyrics.id,acoustic.id],[original,live,other,lyrics,lyrics,acoustic,{...live,channel:'Outra pessoa',id:'fffffffffff'}])
 await f.env.searchVersions('Teste Artista',[original,live],1)
 assert.equal(f.requests.length,1)
 assert.match(f.requests[0],/versions=1/)
 assert.deepEqual(f.results,[lyrics,acoustic])
 assert.deepEqual(Array.from(f.checks.flat()),[original.id,live.id,lyrics.id,acoustic.id])
})

test('Busca cancelada não inicia outras tentativas',async()=>{
 const f=fixture([])
 f.env.revision=2
 await f.env.searchVersions('Teste',[original,live],1)
 assert.equal(f.requests.length,0)
})

test('Uma falha de conexão não dispara outra busca',async()=>{
 const f=fixture([])
 f.env.screenTracks=async()=>false
 await f.env.searchVersions('Teste',[original],1)
 assert.equal(f.requests.length,0)
})
