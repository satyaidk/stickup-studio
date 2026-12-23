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
