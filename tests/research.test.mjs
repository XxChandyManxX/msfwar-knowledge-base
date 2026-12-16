import {test} from 'node:test'
import assert from 'node:assert/strict'
import {extract,render,digest,sources} from '../examples/findings.mjs'
import {collect} from '../examples/research.mjs'
const fixture={videos:[{id:'abcdef12345',title:'War review',channelTitle:'ignored',publishedAt:'2026-12-10T00:00:00Z'}]}
test('only a deterministic digest is submitted and duplicate sources are accepted',async()=>{
 const rows=extract('videos',fixture),sha=await digest(rows)
 const read=async url=>url===sources.videos?fixture:{rows,sha}
 for(let i=0;i<2;i++){
  const result=await collect('videos',read,async (url,options)=>{
   assert.equal(url,'https://msfwar-research.chandlerprisk.workers.dev/v1/videos')
   assert.deepEqual(options.headers,{'X-Msfwar-Digest':sha})
   assert.equal(options.body,undefined)
   assert.equal(options.redirect,'error')
   return {status:200}
  })
  assert.equal(result.shared,true)
  assert.equal(result.rows[0].topic,'war')
  assert.doesNotMatch(JSON.stringify(result),/review|ignored/)
 }
})
test('reject altered snapshots and arbitrary fields in rendered links',async()=>{
 await assert.rejects(collect('videos',async()=>fixture,async()=>({status:503})),/Invalid snapshot/)
 assert.throws(()=>render('videos',{topic:'war',date:'2026-12-10',id:'@everyone'}))
 assert.throws(()=>render('articles',{topic:'war',date:'2026-12-10',id:'../x'}))
 assert.throws(()=>render('battles',{topic:'war',id:'abcdef12345',defense:['@everyone']}))
 await assert.rejects(collect('chat',async()=>{throw Error('blocked')}))
})
test('moderation filters hidden evidence, one exact five versus five lineup per video',()=>{
 const target=['war','abc','xyz','submission',['A','B','C','D','E'],['F','G','H','I','J']]
 const data={videos:[{targetKey:JSON.stringify(target),video:'https://www.youtube.com/watch?v=abcdef12345&t=34s'}]}
 const mods=Object.fromEntries(Array.from({length:1000},(_,i)=>[i,{}]))
 const rows=extract('battles',data,mods)
 assert.match(render('battles',rows[0]),/F, G, H, I, J vs A, B, C, D, E .*34s/)
 mods['war||abc||xyz']={hidden:true}
 assert.throws(()=>extract('battles',data,mods))
})
