import test from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {mkdtempSync,rmSync,readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {hash,load} from '../verify.mjs'
import {autoUpdate,stage,release} from '../examples/updates.mjs'

const root=join(import.meta.dirname,'..')
const base=load(root)
const log=()=>{}
function temp(t){
 const cache=mkdtempSync(join(tmpdir(),'msfwar-test-'))
 t.after(()=>rmSync(cache,{recursive:true,force:true}))
 return cache
}
function fixture(version=1,edit=()=>{}){
 const m=structuredClone(base.m)
 m.captured=new Date(Date.parse(m.captured)+version*1000).toISOString()
 const rows=structuredClone(base.groups.war)
 rows.find(r=>r.title==='Annihilators').attacks[0].team='Test option '+version
 const data=Buffer.from(rows.map(d=>JSON.stringify(d)).join('\n')+'\n')
 m.files.war.sha256=hash(data)
 m.version='v1-'+hash(JSON.stringify(m.files)).slice(0,16)
 edit(m)
 const manifest=Buffer.from(JSON.stringify(m))
 const remote={tag:m.version,sha:hash(manifest)}
 const requests=[]
 async function get(url){
  requests.push(url)
  assert(url.startsWith('https://raw.githubusercontent.com/XxChandyManxX/msfwar-knowledge-base/'+m.version+'/'))
  if(url.endsWith('/manifest.json'))return manifest
  if(url.endsWith('/data/war.jsonl'))return data
  throw Error('Unchanged file requested')
 }
 return {remote,get,requests}
}
test('startup, hourly schedule, single flight, live replacement, offline recovery',async t=>{
 t.mock.timers.enable({apis:['setInterval']})
 const cache=temp(t),update=fixture()
 let unblock,calls=0
 const gate=new Promise(r=>{unblock=r})
 const bot=autoUpdate({cache,log,checkLatest:async()=>{calls++;return update.remote},prepare:async input=>{await gate;return stage(input,update.get)}})
 const {ask}=bot
 const running=bot.refresh()
 assert.equal(bot.refresh(),running)
 assert.equal(calls,1)
 for(let n=0;n<100;n++)assert.match(ask('war','Annihilators'),/Absolute Aforce/)
 unblock()
 assert.equal(await running,'updated')
 assert.equal(update.requests.length,2)
 assert.match(ask('war','Annihilators'),/Test option 1/)
 t.mock.timers.tick(3599999)
 assert.equal(calls,1)
 t.mock.timers.tick(1)
 assert.equal(calls,2)
 assert.equal(await bot.refresh(),'unchanged')
 assert.equal(update.requests.length,2)
 bot.stop()
 const offline=autoUpdate({cache,log,checkLatest:async()=>{throw Error('offline')}})
 assert.equal(await offline.refresh(),'unavailable')
 assert.match(offline.ask('war','Annihilators'),/Test option 1/)
 offline.stop()
})
test('reject wrong digest, broken data, incompatible schema, bad counts, rollback and failed indexing',async t=>{
 const cache=temp(t)
 const input={cache,current:{dir:root,m:base.m}}
 const f=fixture()
 await assert.rejects(stage({...input,remote:{...f.remote,sha:'0'.repeat(64)}},f.get),/manifest checksum/)
 await assert.rejects(stage({...input,remote:f.remote},url=>url.endsWith('jsonl')?Buffer.from('broken'):f.get(url)),/data checksum/)
 for(const candidate of [fixture(1,m=>m.schema=2),fixture(-1),fixture(1,m=>m.files.war.count++)]){
  await assert.rejects(stage({...input,remote:candidate.remote},candidate.get))
 }
 const bot=autoUpdate({cache,log,checkLatest:async()=>f.remote,prepare:async()=>{throw Error('index unavailable')}})
 assert.equal(await bot.refresh(),'unavailable')
 assert.equal(bot.status().sha,base.sha)
 assert.deepEqual(readdirSync(cache),[])
 bot.stop()
})
test('retain one backup and recover from corrupted current data on restart',async t=>{
 const cache=temp(t)
 let f=fixture()
 const bot=autoUpdate({cache,log,checkLatest:async()=>f.remote,prepare:input=>stage(input,f.get)})
 assert.equal(await bot.refresh(),'updated')
 for(let n=2;n<=3;n++){
  f=fixture(n)
  assert.equal(await bot.refresh(),'updated')
 }
 bot.stop()
 assert.equal(readdirSync(cache).filter(p=>p.startsWith('release-')).length,2)
 const {active}=JSON.parse(readFileSync(join(cache,'active.json')))
 writeFileSync(join(cache,active.slot,'data/war.jsonl'),'truncated')
 const recovered=autoUpdate({cache,log,checkLatest:async()=>{throw Error('offline')}})
 assert.match(recovered.ask('war','Annihilators'),/Test option 2/)
 recovered.stop()
})
test('only stable tags with a single digest are eligible and explicit pins stay offline',async t=>{
 const tag_name=base.m.version+'-bot.1'
 const info={tag_name,prerelease:false,draft:false,body:'Manifest SHA-256\n`'+base.sha+'`'}
 assert.deepEqual(await release(async()=>JSON.stringify(info)),{tag:tag_name,sha:base.sha})
 for(const patch of [{draft:true},{prerelease:true},{tag_name:'../bad'},{body:''}]){
  await assert.rejects(release(async()=>JSON.stringify({...info,...patch})))
 }
 let called=false
 const bot=autoUpdate({cache:temp(t),pin:base.sha,checkLatest:()=>{called=true},log})
 assert.equal(await bot.refresh(),'pinned')
 assert.equal(called,false)
})
