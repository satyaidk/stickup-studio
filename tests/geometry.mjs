import {test} from 'node:test'
import assert from 'node:assert/strict'
import {rotation,resize,dragEdge} from '../app/geometry.ts'

test('crop edges isolate one axis and stop at the opposite side',()=>{
 const original=[10,20,80,60]
 assert.deepEqual(dragEdge(original,'w',15,55),[15,20,75,60])
 assert.deepEqual(dragEdge(original,'e',70,35),[10,20,60,60])
 assert.deepEqual(dragEdge(original,'n',78,30),[10,30,80,50])
 assert.deepEqual(dragEdge(original,'s',34,10),[10,20,80,1])
})
test('rotated side resize anchors opposite edge and corners keep ratio',()=>{
 const item={x:50,y:50,w:40,h:20,angle:90}
 const stretched=resize(item,'w',0,-10,true)
 assert.deepEqual(stretched,{...item,y:45,w:50})
 const larger=resize(item,'se',-5,10,true)
 assert.equal(larger.w,50)
 assert.equal(larger.h,25)
 assert.equal(rotation(350,Math.PI/6),20)
 assert.equal(rotation(0,-Math.PI/2),270)
 assert.equal(rotation(0,43*Math.PI/180,true),45)
})
