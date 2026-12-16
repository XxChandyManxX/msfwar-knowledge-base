import test from 'node:test'
import assert from 'node:assert/strict'
import {load,validate} from '../verify.mjs'
import {build} from '../examples/ask.mjs'
const root=import.meta.dirname+'/..'
test('offline answers, source and unknown handling',()=>{
 globalThis.fetch=()=>{throw Error('Network blocked')}
 const ask=build()
 assert.match(ask('war','Annihilators'),/msfwar\.com\/teams\/war[\s\S]*Absolute Aforce/)
 assert.match(ask('arena','Symbiote Six'),/Quicksilver \[Symbiote\]/)
 assert.match(ask('war','Annihilators + unavailable'),/No exact match/)
 assert.match(ask('guides','Kyln: Code Blazes floor 6',2e12),/Past event[\s\S]*Superior-Spider-Man[\s\S]*Jro[\s\S]*&t=20s/)
})
test('reject unrelated fields, bad pins and wrong hosts',()=>{
 assert.throws(()=>load(root,'bad'))
 const row=load(root).groups.war[0]
 assert.throws(()=>validate({...row,privateNotes:'example'},'war'))
 assert.throws(()=>validate({...row,source:'https://example.invalid'},'war'))
})
