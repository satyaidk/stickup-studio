import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import ts from 'typescript'

function withRenderer(request) {
  const source=readFileSync('app/previews.ts','utf8')
  const {outputText}=ts.transpileModule(source,{compilerOptions:{
    target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS
  }})
  const api={}
  new Function('exports','require',outputText)(api,()=>({request}))
  return api
}

test('batch progress advances only for finished images and reuses their previews',async()=>{
  let calls=0
  const {prepareBatch,preview}=withRenderer(async (_,body)=>{
    calls++
    return {json:async()=>body.items.map(()=>btoa('png')),blob:async()=>new Blob(['png'])}
  })
  const items=Array.from({length:18},(_,n)=>({id:String(n),angle:0,x:0,y:0}))
  const steps=[]
  await prepareBatch({items},items,count=>steps.push(count))
  assert.deepEqual(steps,items.map((_,n)=>n+1))
  assert.equal(calls,4)
  await preview({items:[items[0]]})
  assert.equal(calls,4)
})

test('failed batch does not claim completion',async()=>{
  const {prepareBatch}=withRenderer(async()=>{throw Error('offline')})
  const steps=[]
  await assert.rejects(prepareBatch({},[{id:'a'}],count=>steps.push(count)),/offline/)
  assert.deepEqual(steps,[])
})
