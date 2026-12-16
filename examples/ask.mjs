import {load} from '../verify.mjs'
import {pathToFileURL} from 'node:url'
const key=s=>s.trim().normalize('NFKC').replace(/\s+/g,' ').toLowerCase()
export function build(dir=import.meta.dirname+'/..',pin=process.env.KB_PIN){
 return reader(index(load(dir,pin)))
}
export function index({m,groups}){
 const byName=new Map(),events=new Map()
 for(const [mode,rows] of Object.entries(groups))for(const r of rows){
  if(r.kind==='event')events.set(r.source,r)
  const k=mode+'|'+key(r.title)
  if(!byName.has(k))byName.set(k,[])
  byName.get(k).push(r)
 }
 return {m,byName,events}
}
export function reader({m,byName,events}){
 return (mode,title,now=Date.now())=>{
  const hits=byName.get(mode+'|'+key(title))
  const header='MSFWAR · '+m.version+' · snapshot '+m.captured.slice(0,10)
  if(!hits)return header+'\nNo exact match. Check the mode and full name.'
  const first=hits[0],listing=events.get(first.source)
  const lines=[header,first.title,first.source,'Listed options only. Check the source for conditions and current availability.']
  if(listing?.end&&listing.end<now)lines.push('Past event')
  for(const r of hits){
   if(r.kind==='counter')for(const a of r.attacks){
    lines.push([a.team,a.punch,a.globals,a.conditionsOmitted?'see source for notes':null,...a.videos.map(v=>v.url)].filter(Boolean).join(' · '))
   }
   if(r.kind==='guide'){
    if(r.slots.length)lines.push(r.slots.map(s=>s.join(' or ')||'unknown').join(', '))
    if(r.power)lines.push('Power as listed '+r.power+' ('+r.powerBasis+')')
    if(r.creator)lines.push('Credit · '+r.creator)
    for(const v of r.videos)lines.push(v.url)
   }
  }
  return lines.join('\n')
 }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [mode,title]=process.argv.slice(2)
 if(!mode||!title)throw Error('Usage: node examples/ask.mjs war Annihilators')
 console.log(build()(mode,title))
}
