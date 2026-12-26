import test from 'node:test'
import assert from 'node:assert/strict'
import {project, createItem} from '../app/model.ts'
import {pagesOf, activate, revisePages} from '../app/pages.ts'
import {paginate, fits} from '../app/packing.ts'

const sticker=createItem({id:crypto.randomUUID(),w:400,h:300,bytes:200,alpha:true})
const doc={id:crypto.randomUUID(),version:1,sheet:true,name:'Test',ppi:300,gap:4,
  background:{mode:'solid',color:'#fafafa'},items:[sticker]}

test('legacy sheets, blank pages, independent duplicates, reorder, save and delete',()=>{
  assert.deepEqual(project.parse(doc),doc)
  const blank=revisePages(doc,'add')
  assert.deepEqual(blank.items,[])
  assert.deepEqual(blank.background,doc.background)
  assert.equal(blank.gap,4)
  const back=activate(blank,pagesOf(blank),0)
  const duplicate=revisePages(back,'duplicate')
  assert.notEqual(duplicate.items[0].id,sticker.id)
  assert.equal(duplicate.items[0].asset.id,sticker.asset.id)
  const moved=revisePages(duplicate,'later')
  assert.equal(moved.pageIndex,2)
  const saved=project.parse(JSON.parse(JSON.stringify(moved)))
  assert.deepEqual(pagesOf(saved).map(p=>p.items.length),[1,0,1])
  assert.deepEqual(pagesOf(revisePages(saved,'delete')),pagesOf(blank))
  assert.equal(revisePages(doc,'delete'),doc)
  assert.equal(project.safeParse({...doc,pageIndex:2}).success,false)
})

test('guides follow pages and can be edited independently',()=>{
 const guides=[{axis:'x',at:40.5},{axis:'y',at:222}]
 const book=revisePages({...doc,guides},'duplicate')
 assert.deepEqual(book.guides,guides)
 const revised=project.parse({...book,guides:[]})
 assert.deepEqual(activate(revised,pagesOf(revised),0).guides,guides)
 assert.deepEqual(revisePages(revised,'earlier').guides,[])
 assert.equal(project.safeParse({...doc,guides:[{axis:'x',at:220}]}).success,false)
})

test('batch overflow preserves size and every identity across A4 sheets',()=>{
  const batch=Array.from({length:56},()=>({...sticker,id:crypto.randomUUID(),w:62,h:70}))
  const pages=paginate(batch,3)
  assert.ok(pages.length>1)
  assert.deepEqual(pages.flat().map(i=>i.id),batch.map(i=>i.id))
  for(const items of pages)assert.ok(items.every(i=>i.w===62&&i.h===70&&fits(i,items,3)))
  assert.equal(paginate([{...sticker,w:210}],3),undefined)
})
