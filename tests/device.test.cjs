const test = require('node:test')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const fs = require('node:fs')
const path = require('node:path')

function setup(names) {
 const env = {document:{getElementById:()=>({})}}
 vm.createContext(env)
 for(const name of ['check','device']){
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../static/'+name+'.js'),'utf8'),env)
 }
 vm.runInContext('globalThis.files=deviceFiles;globalThis.key=localKey',env)
 for(const [idx,name] of names.entries()){
  const file={name,size:100,lastModified:idx}
  env.files.set(env.key(file),file)
 }
 return env
}

test('Busca no dispositivo por título e artista sem distinguir acentos',()=>{
 const env=setup(['Banda - Verão.mp3','Grupo - Inverno.flac'])
 assert.equal(env.deviceMatches('verao banda').length,1)
 assert.equal(env.deviceMatches('verao grupo').length,0)
})

test('A troca exige artista e título correspondentes e uma única opção',()=>{
 const env=setup(['Banda - Verão.mp3','Outra Banda - Verão.mp3'])
 const song={title:'Verão (Official Video)',channel:'Banda - Topic'}
 assert.equal(env.sameRecording(song).title,'Verão')
 assert.equal(env.sameRecording({...song,channel:'YouTube'}),undefined)
 assert.equal(env.sameRecording({...song,title:'Verão ao vivo'}),undefined)
 env.files.set('duplicate',{name:'Banda - Verão.wav',size:80,lastModified:4})
 assert.equal(env.sameRecording(song),undefined)
})
