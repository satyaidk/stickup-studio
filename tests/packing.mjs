import test from 'node:test'
import assert from 'node:assert/strict'
import {arrange,place,fits,alignLayers,bounds,translateSelection,snapMove} from '../app/packing.ts'
import {createItem} from '../app/model.ts'
const asset={id:crypto.randomUUID(),w:300,h:200,alpha:true,bytes:100}
test('snapping uses screen distance, rigid bounds and print clearance',()=>{
 const a={...createItem(asset),x:50,y:60,w:20,h:10,angle:90,border:1}
 const b={...a,id:crypto.randomUUID(),x:90}
 const page={items:[a,b],guides:[{axis:'x',at:112}]}
 const pair=[a.id,b.id]
 const move=snapMove(page,pair,41,12,3)
 assert.equal(move.dx,42)
 assert.equal(move.lineX,112)
 assert.equal(snapMove(page,pair,41,12,8).dx,41)
 assert.equal(snapMove(page,[a.id],24,0,3).dx,25)
 assert.equal(snapMove(page,[a.id],-38,0,3).dx,-39)
 assert.equal(snapMove(page,[a.id],39,0,3).lineX,undefined)
 assert.equal(snapMove({items:[a,{...b,hidden:true}]},[a.id],24,0,3).dx,24)
})
test('alignment and equal gaps use rotated print bounds and preserve groups',()=>{
 const items=[25,70,170].map((x,n)=>({...createItem(asset),w:20,h:10,x,y:30+n*30,angle:n===1?90:0,border:2}))
 const ids=items.map(i=>i.id)
 const spaced=alignLayers(items,ids,'x','space',3)
 assert.equal(spaced[1].x,97.5)
 const top=alignLayers(spaced,ids,'y','start',3)
 assert.ok(top.every(i=>Math.abs(i.y-bounds(i).h/2-23)<.00001))
 assert.equal(alignLayers(top,ids,'x','center',3),undefined)
 const groupId=crypto.randomUUID()
 const grouped=items.map((i,n)=>n<2?{...i,groupId}:{...i,locked:true})
 const right=alignLayers(grouped,ids.slice(0,2),'x','end',3)
 assert.equal(right[1].x,198)
 assert.equal(right[1].x-right[0].x,45)
 assert.equal(translateSelection(grouped,ids,1,1,3),undefined)
 assert.deepEqual(arrange(grouped,3),grouped)
})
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
