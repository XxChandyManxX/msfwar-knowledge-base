import {createHash} from 'node:crypto'
import {readFileSync,lstatSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
export const hash=data=>createHash('sha256').update(data).digest('hex')
const keys=['war','crucible','arena','guides']
function check(ok,msg='Invalid record'){if(!ok)throw Error(msg)}
function fields(o,names){
 check(o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join(' ')===names.split(' ').sort().join(' '),'Unknown or missing field')
}
const str=s=>typeof s==='string'&&s.trim()&&s.length<150&&!/[<>@\u0000-\u001f]|https?:|\d{12}/i.test(s)
const digest=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s)
function videos(list){
 check(Array.isArray(list))
 for(const v of list){
  fields(v,'url seconds')
  const m=/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}(?:&t=(\d{1,6})s)?(?:&lc=[\w.-]{1,100})?$/.exec(v.url)
  check(m&&v.seconds===(m[1]?Number(m[1]):null),'Invalid recording')
 }
}
export function validate(d,k){
 check(digest(d.id)&&str(d.title))
 if(k!=='guides'){
  fields(d,'id kind title source mode attacks')
  check(d.kind==='counter'&&d.mode===k&&d.source==='https://www.msfwar.com/'+(k==='arena'?'':'teams/'+k))
  check(Array.isArray(d.attacks)&&d.attacks.length)
  for(const a of d.attacks){
   fields(a,'team punch globals conditionsOmitted videos')
   check(str(a.team)&&(a.punch===null||str(a.punch))&&[null,'during globals','before/after globals'].includes(a.globals)&&typeof a.conditionsOmitted==='boolean')
   videos(a.videos)
  }
  return
 }
 check(/^https:\/\/www\.msfwar\.com\/event\/[\w-]+$/.test(d.source)&&Number.isSafeInteger(d.updatedAt))
 if(d.kind==='event'){
  fields(d,'id kind title source start end recurring status updatedAt')
  check([d.start,d.end].every(t=>t===null||Number.isSafeInteger(t))&&typeof d.recurring==='boolean'&&['active','permanent','auto'].includes(d.status))
  return
 }
 fields(d,'id kind title source unit number mode updatedAt slots power powerBasis iso isoBasis creator videos')
 check(d.kind==='guide'&&str(d.mode)&&str(d.unit)&&Number.isInteger(d.number))
 check(Array.isArray(d.slots)&&d.slots.every(s=>Array.isArray(s)&&s.every(str)))
 check(d.power===null||typeof d.power==='string'&&/^\d[\d,.]{0,12}M?$/.test(d.power))
 check(['calculated','unspecified'].includes(d.powerBasis)&&['suggested','demonstrated','unspecified'].includes(d.isoBasis))
 check(Array.isArray(d.iso)&&d.iso.every(p=>Array.isArray(p)&&p.length===2&&d.slots.flat().includes(p[0])&&['Raider','Striker','Skirmisher','Fortifier','Healer'].includes(p[1])))
 check(d.creator===null||str(d.creator))
 videos(d.videos)
 check(d.slots.flat().length||d.videos.length)
}
export function load(dir,pin){
 function file(path,max){
  const p=join(dir,path),st=lstatSync(p)
  check(st.isFile()&&st.size<=max,'Unsafe file')
  return readFileSync(p)
 }
 const raw=file('manifest.json',8192),sha=hash(raw)
 check(pin===undefined||sha===pin,'Manifest pin mismatch')
 const m=JSON.parse(raw)
 fields(m,'schema version captured files')
 fields(m.files,keys.join(' '))
 check(m.schema===1&&new Date(m.captured).toISOString()===m.captured&&Date.parse(m.captured)<=Date.now()+300000,'Unsupported manifest')
 check(m.version==='v1-'+hash(JSON.stringify(m.files)).slice(0,16),'Invalid version')
 const ids=new Set(),groups={}
 check(lstatSync(join(dir,'data')).isDirectory(),'Unsafe data folder')
 for(const k of keys){
  const f=m.files[k],buf=file('data/'+k+'.jsonl',16000000)
  fields(f,'count sha256')
  check(hash(buf)===f.sha256,'Checksum mismatch for '+k)
  groups[k]=buf.toString().trimEnd().split('\n').map(line=>{
   const d=JSON.parse(line)
   check(JSON.stringify(d)===line,'Noncanonical JSON')
   validate(d,k)
   check(!ids.has(d.id),'Duplicate ID')
   ids.add(d.id)
   return d
  })
  check(groups[k].length===f.count,'Incorrect count')
 }
 const events=new Set(groups.guides.filter(d=>d.kind==='event').map(d=>d.source))
 check(groups.guides.every(d=>events.has(d.source)),'Missing event listing')
 return {m,sha,groups}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const {m,sha}=load(process.argv[2]||'.',process.argv[3])
 console.log(m.version,m.captured,sha)
}
