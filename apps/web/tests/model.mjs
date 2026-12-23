import test from 'node:test'
import assert from 'node:assert/strict'
import {createItem,quality,project} from '../app/model.ts'
test('physical dimensions, native quality and document round trip',()=>{
 const a=createItem({id:crypto.randomUUID(),w:1200,h:600,alpha:true,bytes:10})
 assert.equal(a.h,30)
 assert.equal(quality(a),508)
 const b={...a,w:120,h:60,id:crypto.randomUUID(),angle:27,x:32}
 assert.equal(quality(b),254)
 const doc={version:1,id:crypto.randomUUID(),name:'Test',sheet:true,ppi:300,items:[a,b]}
 assert.deepEqual(project.parse(JSON.parse(JSON.stringify(doc))),doc)
 assert.equal(project.safeParse({...doc,items:[{...a,crop:[1,0,0,0]}]}).success,false)
 assert.equal(project.safeParse({...doc,id:'../file'}).success,false)
})
