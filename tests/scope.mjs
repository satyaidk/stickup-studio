import test from 'node:test'
import assert from 'node:assert/strict'
import {toggleSelection,updateTargets} from '../app/scope.ts'
import {bounds,arrange,fits} from '../app/packing.ts'
test('one, selection and all scopes leave unrelated settings intact',()=>{
 const items=['a','b','c'].map(id=>({id,w:30,h:20,angle:0,border:0,color:'#ffffff'}))
 const ids=toggleSelection(['a'],'c')
 assert.deepEqual(toggleSelection(ids,'a'),['c'])
 const patch={border:2,outline:{width:1,color:'#123456'},enhance:{deblur:60}}
 for(const [scope,result] of [['one',[0,0,2]],['selection',[2,0,2]],['all',[2,2,2]]]){
   const updated=updateTargets(items,items[2],ids,scope,patch)
   assert.deepEqual(updated.map(i=>i.border),result)
   assert.equal(updated[0].color,'#ffffff')
   assert.equal(bounds(updated[2]).w,36)
   if(scope!=='all')assert.equal(updated[1],items[1])
   const packed=arrange(updated,3)
   assert.ok(packed.every(a=>fits(a,packed,3)))
 }
 assert.ok(items.every(a=>a.border===0))
})
