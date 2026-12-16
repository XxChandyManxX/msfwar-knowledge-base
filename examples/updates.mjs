import {Worker,workerData,parentPort,isMainThread} from 'node:worker_threads'
import {readFileSync,mkdirSync,writeFileSync,renameSync,rmSync,mkdtempSync,lstatSync} from 'node:fs'
import {join,basename} from 'node:path'
import {randomUUID} from 'node:crypto'
import {load,hash} from '../verify.mjs'
import {index,reader} from './ask.mjs'

const repository='XxChandyManxX/msfwar-knowledge-base'
const latest='https://api.github.com/repos/'+repository+'/releases/latest'
const categories=['war','crucible','arena','guides']
const hourly=60*60*1000
const validPin=s=>typeof s==='string'&&/^[0-9a-f]{64}$/.test(s)
const validSlot=s=>typeof s==='string'&&/^release-[A-Za-z0-9]{6}$/.test(s)
function check(ok,message){if(!ok)throw Error(message)}

async function download(url,limit){
 const res=await fetch(url,{redirect:'error',credentials:'omit',signal:AbortSignal.timeout(15000),
  headers:{'User-Agent':'MSFWAR-local-reader/1'}})
 check(res.ok,'GitHub HTTP '+res.status)
 const chunks=[]
 let size=0
 for await(const bytes of res.body){
  size+=bytes.length
  check(size<=limit,'Download too large')
  chunks.push(bytes)
 }
 return Buffer.concat(chunks)
}
export async function release(get=download){
 const info=JSON.parse(await get(latest,256000))
 const tag=info.tag_name
 const pins=[...(info.body||'').matchAll(/Manifest SHA-256\s+`([a-f0-9]{64})`/g)]
 check(info.draft===false&&info.prerelease===false&&/^v1-[a-f0-9]{16}(?:-bot\.\d+)?$/.test(tag)&&pins.length===1,'Unsupported release')
 return {tag,sha:pins[0][1]}
}

// Only this local code runs in the worker. GitHub supplies JSON data only.
export async function stage({cache,current,remote},get=download){
 const base='https://raw.githubusercontent.com/'+repository+'/'+remote.tag+'/'
 const raw=await get(base+'manifest.json',8192)
 check(hash(raw)===remote.sha,'Invalid manifest checksum')
 const m=JSON.parse(raw)
 check(m.schema===1&&m.version===remote.tag.split('-bot.')[0]&&m.captured>current.m.captured,'Incompatible or older release')
 check(new Date(m.captured).toISOString()===m.captured&&Date.parse(m.captured)<=Date.now()+300000,'Invalid date')
 mkdirSync(cache,{recursive:true,mode:0o700})
 check(lstatSync(cache).isDirectory(),'Unsafe cache')
 const dir=mkdtempSync(join(cache,'release-'))
 try{
  mkdirSync(join(dir,'data'))
  writeFileSync(join(dir,'manifest.json'),raw)
  for(const k of categories){
   const path='data/'+k+'.jsonl',pin=m.files[k].sha256
   check(validPin(pin)&&Number.isSafeInteger(m.files[k].count)&&m.files[k].count>0,'Invalid category')
   let bytes
   if(current.m.files[k].sha256===pin){
    try{bytes=readFileSync(join(current.dir,path))}catch{}
   }
   if(!bytes||hash(bytes)!==pin)bytes=await get(base+path,16000000)
   check(hash(bytes)===pin,'Invalid data checksum')
   writeFileSync(join(dir,path),bytes)
  }
  const prepared=index(load(dir,remote.sha))
  return {slot:basename(dir),sha:remote.sha,prepared}
 }catch(err){
  rmSync(dir,{recursive:true,force:true})
  throw err
 }
}
if(!isMainThread&&workerData?.task==='msfwar-update'){
 parentPort.postMessage(await stage(workerData))
}
function background(input){
 return new Promise((resolve,reject)=>{
  const worker=new Worker(new URL(import.meta.url),{workerData:{task:'msfwar-update',...input},env:{},execArgv:[]})
  worker.once('message',resolve)
  worker.once('error',reject)
  worker.once('exit',()=>reject(Error('Update worker exited')))
 })
}
function startup(root,cache,pin){
 const bundled=load(root,pin)
 if(pin===undefined){
  try{
   const state=JSON.parse(readFileSync(join(cache,'active.json')))
   for(const c of [state.active,state.previous]){
    if(!validSlot(c?.slot)||!validPin(c.sha))continue
    try{
     const dir=join(cache,c.slot)
     if(!lstatSync(dir).isDirectory())continue
     const local=load(dir,c.sha)
     if(local.m.captured>bundled.m.captured)return {prepared:index(local),dir,slot:c.slot,sha:c.sha}
    }catch{}
   }
  }catch{}
 }
 return {prepared:index(bundled),dir:root,sha:bundled.sha}
}
function commit(cache,next,current){
 const state=join(cache,'active.json'),tmp=join(cache,randomUUID()+'.tmp')
 let expired
 try{expired=JSON.parse(readFileSync(state)).previous?.slot}catch{}
 const previous=current.slot?{slot:current.slot,sha:current.sha}:null
 writeFileSync(tmp,JSON.stringify({active:{slot:next.slot,sha:next.sha},previous}),{mode:0o600})
 renameSync(tmp,state)
 if(validSlot(expired)&&expired!==next.slot&&expired!==current.slot){
  try{rmSync(join(cache,expired),{force:true,recursive:true})}catch{}
 }
}
export function autoUpdate({root=join(import.meta.dirname,'..'),cache=join(root,'.msfwar-cache'),
 pin=process.env.KB_PIN,checkLatest=release,prepare=background,log=console.log}={}){
 let current=startup(root,cache,pin),ask=reader(current.prepared),pending,timer
 const status=()=>({version:current.prepared.m.version,sha:current.sha,captured:current.prepared.m.captured})
 async function run(){
  if(pin!==undefined)return 'pinned'
  const remote=await checkLatest()
  if(remote.sha===current.sha)return 'unchanged'
  const next=await prepare({cache,remote,current:{dir:current.dir,m:current.prepared.m}})
  check(validSlot(next.slot)&&next.sha===remote.sha,'Invalid staged update')
  const replacement=reader(next.prepared)
  commit(cache,next,current)
  current={...next,dir:join(cache,next.slot)}
  ask=replacement
  return 'updated'
 }
 function refresh(){
  if(!pending)pending=run().catch(()=> 'unavailable').finally(()=>{pending=null})
  return pending
 }
 function tick(){
  refresh().then(result=>log('MSFWAR data · '+result+' · serving '+status().version))
 }
 if(pin===undefined){
  timer=setInterval(tick,hourly)
  timer.unref()
  tick()
 }else log('MSFWAR data pinned · '+status().version)
 return {ask:(...args)=>ask(...args),refresh,status,stop:()=>clearInterval(timer)}
}
