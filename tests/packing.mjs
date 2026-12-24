import test from 'node:test'
import assert from 'node:assert/strict'
import {arrange,place,fits} from '../app/packing.ts'
import {createItem} from '../app/model.ts'
const asset={id:crypto.randomUUID(),w:300,h:200,alpha:true,bytes:100}
test('template layout preserves identities, physical sizes and rotated border clearance',()=>{
 const items=Array.from({length:18},(_,j)=>({...createItem(asset),angle:j%3*30,border:1,w:35,h:20}))
 const result=arrange(items,3)
 assert.ok(result)
 assert.deepEqual(result.map(a=>a.id),items.map(a=>a.id))
 for(const a of result)assert.ok(fits(a,result,3))
 const moved=place({...result[0],x:result[1].x,y:result[1].y,w:44,h:25},result,3)
 assert.ok(moved&&fits(moved,result,3))
 assert.equal(result[0].w,35)
 assert.equal(moved.w,44)
 assert.equal(place({...result[1],w:300},result,3),undefined)
 assert.equal(arrange(items.map(a=>({...a,w:150,h:150})),3),undefined)
})
test('free placement stays put, page edges snap inside margin',()=>{
 const a=createItem(asset)
 assert.deepEqual(place(a,[],3),a)
 assert.equal(place({...a,x:0},[],3).x,35)
})

test('moving a set is atomic and respects fixed neighbors, borders and margins', async()=>{
  const {translateSelection,placeCopies}=await import('../app/packing.ts')
  const items=[30,70,110].map((x,id)=>({id:String(id),x,y:25,w:20,h:20,border:2,angle:0}))
  const moved=translateSelection(items,['0','1'],5,0,3)
  assert.deepEqual(moved.map(i=>i.x),[35,75,110])
  assert.equal(moved[2],items[2])
  assert.equal(translateSelection(items,['0','1'],14,0,3),undefined)
  assert.equal(translateSelection(items,['0','1'],-14,0,3),undefined)
  const copies=[{...items[0],id:'a'},{...items[0],id:'b',w:220}]
  assert.equal(placeCopies(items,copies,3),undefined)
  assert.deepEqual(items.map(i=>i.x),[30,70,110])
})
