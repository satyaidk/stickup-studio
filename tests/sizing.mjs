import {test} from 'node:test'
import assert from 'node:assert/strict'
import {edgeAllowance,resizeDimension,validDimensions} from '../app/sizing.ts'

test('linked 5 cm sticker includes both rings and preserves artwork ratio',()=>{
 const item={w:40,h:20,border:1.5,outline:{width:.5}}
 const edge=edgeAllowance(item)
 const size=resizeDimension(item,item,'w',5,10,edge,true)
 assert.deepEqual(size,{w:46,h:23})
 assert.equal(size.w+edge,50)
 assert.deepEqual(resizeDimension(item,item,'h',27,1,edge,true),size)
})
test('unlocked dimensions, unit conversion and invalid targets',()=>{
 const item={w:40,h:20,border:0}
 assert.equal(edgeAllowance(item),0)
 const size=resizeDimension(item,item,'w',3.5,10,0,false)
 assert.deepEqual(resizeDimension(item,size,'h',12,1,0,false),{w:35,h:12})
 assert.equal(validDimensions(resizeDimension(item,item,'w',2,1,4,true)),false)
 assert.equal(validDimensions({w:501,h:100}),false)
})
