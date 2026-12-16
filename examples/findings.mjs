// The research process receives no questions, Discord client or chat history.
export const sources={
 articles:'https://api-prod.marvelstrikeforce.com/services/twill/getArticles?lang=en&pageSize=72&pageStart=0',
 videos:'https://api.msfwar.com/api/videos',
 battles:'https://api.msfwar.com/api/counters-approved'
}
const topics={war:/\bwar\b/i,crucible:/\b(crucible|cc)\b/i,arena:/\barena\b/i,raid:/\braids?\b/i,tower:/\btower\b/i,
 battleworld:/\bbattleworld\b/i,events:/\b(events?|milestones?|battle plan)\b/i,characters:/\b(reworks?|characters?|kits?|reveal)\b/i}
const video=id=>typeof id==='string'&&/^[\w-]{11}$/.test(id)
const roster=a=>Array.isArray(a)&&a.length===5&&new Set(a).size===5&&a.every(x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,70}$/.test(x))
const slug=id=>typeof id==='string'&&/^[a-z0-9-]{1,180}$/.test(id)
export const modes=['war','crucible','arena']
export async function json(url,max=2000000){
 const r=await fetch(url,{signal:AbortSignal.timeout(12000),redirect:'manual'})
 if(!r.ok)throw Object.assign(Error('Feed unavailable'),{status:r.status})
 let n=0,s=''
 const decoder=new TextDecoder()
 for await(const chunk of r.body){
  if((n+=chunk.length)>max)throw Error('Feed too large')
  s+=decoder.decode(chunk,{stream:true})
 }
 return JSON.parse(s+decoder.decode())
}
export function extract(kind,data,overrides){
 const rows=[]
 if(kind==='battles'){
  if(!overrides||Object.keys(overrides).length<1000)throw Error('Missing moderation')
  for(const item of data.videos){
   let target
   try{target=JSON.parse(item.targetKey)}catch{continue}
   if(!Array.isArray(target)||target.length!==6)continue
   const [m,def,atk,source,d,a]=target,mode=m==='cru'?'crucible':m
   if(!modes.includes(mode)||!roster(d)||!roster(a)||typeof def!=='string'||typeof atk!=='string')continue
   const edit=overrides[[m,def,atk].map(x=>x.trim().toLowerCase()).join('||')]
   if(edit?.deleted||edit?.hidden||edit?.autoHidden||edit?.name)continue
   const match=/^https:\/\/(?:www\.youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{11})(?:[?&]t=(\d{1,5})s?)?$/.exec(item.video)
   if(match)rows.push({topic:mode,id:match[1],seconds:Number(match[2]||0),defense:d,attack:a})
  }
 }else{
  for(const item of kind==='articles'?data:data.videos){
   const article=kind==='articles',id=article?item.slug:item.id
   const time=Date.parse(article?item.date:item.publishedAt)
   if(!(article?slug(id):video(id))||!Number.isFinite(time))continue
   const tags=Object.keys(topics).filter(t=>topics[t].test(item.title))
   for(const topic of tags.length?tags:['general'])rows.push({topic,id,date:new Date(time).toISOString().slice(0,10)})
  }
  rows.sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:0)
 }
 if(!rows.length)throw Error('No evidence')
 return rows.slice(0,750)
}
export async function findings(kind,get=json){
 if(!Object.hasOwn(sources,kind))throw Error('Unknown source')
 const [data,mods]=await Promise.all([get(sources[kind]),kind==='battles'?get('https://api.msfwar.com/api/counters-mod',8000000):null])
 return extract(kind,data,mods?.overrides)
}
export async function digest(rows){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(rows)))
 return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('')
}
export function render(kind,row){
 const {topic,id,date,defense,attack,seconds}=row
 if(!Object.hasOwn(topics,topic)&&topic!=='general')throw Error('Invalid topic')
 if(kind==='battles'){
  if(!modes.includes(topic)||!video(id)||!roster(defense)||!roster(attack)||!Number.isInteger(seconds)||seconds<0||seconds>99999)throw Error('Invalid battle')
  return 'Listed attack '+attack.join(', ')+' vs '+defense.join(', ')+' · https://www.youtube.com/watch?v='+id+(seconds?'&t='+seconds+'s':'')
 }
 if(!/^\d{4}-\d\d-\d\d$/.test(date)||typeof date!=='string')throw Error('Invalid date')
 if(kind==='articles'&&slug(id))return date+' · Official · https://marvelstrikeforce.com/en/updates/'+id
 if(kind==='videos'&&video(id))return date+' · Video · https://www.youtube.com/watch?v='+id
 throw Error('Invalid record')
}
