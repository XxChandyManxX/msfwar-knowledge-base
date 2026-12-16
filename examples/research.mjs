import {Worker,isMainThread,workerData,parentPort} from 'node:worker_threads'
import {sources,json,findings,digest,render} from './findings.mjs'
const base='https://msfwar-research.chandlerprisk.workers.dev/v1/'
export async function collect(kind,read=json,send=fetch){
 const url=base+kind
 let shared=false
 try{
  const rows=await findings(kind,read)
  const r=await send(url,{method:'POST',redirect:'error',credentials:'omit',signal:AbortSignal.timeout(12000),headers:{'X-Msfwar-Digest':await digest(rows)}})
  shared=r.status===200
 }catch{}
 const current=await read(url,300000)
 if(!Array.isArray(current.rows)||!current.rows.length||current.rows.length>750||await digest(current.rows)!==current.sha)throw Error('Invalid snapshot')
 return {kind,shared,rows:current.rows.map(row=>({topic:row.topic,line:render(kind,row)}))}
}
if(!isMainThread&&workerData==='msfwar-research'){
 await Promise.all(Object.keys(sources).map(async kind=>{
  try{parentPort.postMessage(await collect(kind))}catch{parentPort.postMessage({kind})}
 }))
}
export function research(log=console.log){
 const latest=new Map()
 let active
 function tick(){
  if(active)return
  try{
   active=new Worker(new URL(import.meta.url),{workerData:'msfwar-research',env:{},execArgv:[]})
   active.on('message',({kind,rows,shared})=>{
    if(rows)latest.set(kind,rows)
    log('MSFWAR research · '+kind+' · '+(!rows?'unavailable':shared?'verified':'read only'))
   })
   active.on('error',()=>log('MSFWAR research unavailable'))
   active.once('exit',()=>{active=null})
   active.unref()
  }catch{log('MSFWAR research unavailable')}
 }
 const timer=setInterval(tick,3600000)
 timer.unref()
 tick()
 return {stop(){clearInterval(timer);active?.terminate()},ask(name){
  const topic=name.trim().toLowerCase()
  const lines=['Public sources · Topic matches and recorded lineups. Check the source for outcomes and conditions.']
  for(const kind of ['articles','videos','battles']){
   const items=latest.get(kind)?.filter(row=>row.topic===topic).slice(0,3)||[]
   for(const {line} of items)if(lines.join('\n').length+line.length<1880)lines.push(line)
  }
  return lines.length>1?lines.join('\n'):'No sources loaded for that topic. Try war, crucible, arena, raid, tower, battleworld, events, characters or general after the background check.'
 }}
}
