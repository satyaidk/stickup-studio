import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash,randomBytes} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {readFileSync,mkdirSync,writeFileSync,rmSync,mkdtempSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import ts from 'typescript'
import {createItem} from '../app/model.ts'

test('local route integration with SQLite and Python',async t=>{
 const root=process.cwd(),temp=mkdtempSync(resolve('test-'))
 try{
 mkdirSync(temp+'/api/action',{recursive:true})
 mkdirSync(temp+'/healthz',{recursive:true})
 for(const [from,to] of [['model','model'],['packing','packing'],['pages','pages'],['imageWorker','imageWorker'],['workspaceAccess','workspaceAccess'],['studioStorage','studioStorage'],['healthz/route','healthz/route'],['api/[action]/route','api/action/route']]){
 const js=ts.transpileModule(readFileSync('app/'+from+'.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,rewriteRelativeImportExtensions:true,target:ts.ScriptTarget.ES2022}}).outputText
 writeFileSync(temp+'/'+to+'.js',js)
 }
 writeFileSync(temp+'/package.json','{"type":"commonjs"}')
 process.env.STUDIO_DATA=temp+"/data"
 const {GET,POST}=await import(pathToFileURL(temp+'/api/action/route.js'))
 const {GET:health}=await import(pathToFileURL(temp+'/healthz/route.js'))
 const chunk=new Uint8Array(1024*1024)
 let emitted=0,cancelled=false
 const oversized=new ReadableStream({
   pull(controller){
     emitted++
     if(emitted<20)controller.enqueue(chunk)
     else controller.close()
   },
   cancel(){cancelled=true}
 })
 const rejected=await POST(new Request('http://localhost/api/projects',{
   method:'POST',body:oversized,duplex:'half'
 }))
 assert.equal(rejected.status,400)
 assert.match((await rejected.json()).error,/over 2 MB/)
 assert.equal(cancelled,true)
 assert.ok(emitted<20)
 async function api(path,body){
 const data=Buffer.isBuffer(body)?body:Buffer.from(JSON.stringify(body||{}))
 const res=await (body?POST:GET)(new Request('http://localhost/api/'+path,body?{method:'POST',body:data}:{}))
 if(!res.ok)throw Error(await res.text())
 if(res.headers.get('Content-Type').includes('svg'))return res.text()
 return /png|pdf/.test(res.headers.get('Content-Type'))?Buffer.from(await res.arrayBuffer()):res.json()
 }
 const py=(code,input)=>execFileSync(process.env.STUDIO_PYTHON||'python',['-c',code],{input})
 const png=py("from PIL import Image,ImageDraw;import sys;i=Image.new('RGB',(300,300),'white');ImageDraw.Draw(i).ellipse((60,60,240,240),'red');i.save(sys.stdout.buffer,'PNG')")
 await assert.rejects(api('assets',Buffer.from('bad')))
 const a=await api('assets',png)
 assert.equal(a.w,300)
 assert.deepEqual(readFileSync(temp+'/data/'+a.id+'.original'),png)
 const i={...createItem(a),remove:true,w:50,h:50}
 const doc={version:1,id:crypto.randomUUID(),name:'test',ppi:300,sheet:true,items:[i]}
 // Autosaves are independent of the last explicit project save.
 const key=crypto.randomUUID()
 const write=(seq,d)=>api('drafts?id='+key+'&seq='+seq,d)
 await api('projects',doc)
 const changed={...doc,name:'Proof',otherPages:[{items:[i]}],pageIndex:1}
 await write(2,changed)
 await write(1,doc)
 assert.deepEqual(await api('drafts?id='+key),changed)
 assert.deepEqual(await api('projects?id='+doc.id),doc)
 assert.equal((await api('drafts'))[0].pages,2)
 await assert.rejects(write(3,{...doc,items:[{}]}))
 assert.deepEqual(await api('drafts?id='+key),changed)
 await api('projects?draft='+key+'&seq=4',changed)
 await write(3,doc)
 assert.deepEqual(await api('drafts'),[])
 const versions=await api('versions?id='+doc.id)
 assert.equal(versions.length,1)
 assert.deepEqual(await api('versions?id='+doc.id+'&version='+versions[0].id),doc)
 await api('projects',changed)
 assert.equal((await api('versions?id='+doc.id)).length,1)
 await assert.rejects(api('projects?base=0',doc))
 assert.deepEqual(await api('projects?id='+doc.id),changed)
 await write(5,doc)
 await assert.rejects(api('discard?id='+key+'&seq=4',{}))
 assert.equal((await api('drafts')).length,1)
 await api('discard?id='+key+'&seq=5',{})
 assert.deepEqual(await api('drafts'),[])
 const {boxes,paths}=await api('render',{...doc,mode:'detect'})
 assert.equal(boxes.length,1)
 assert.ok(paths[0][0].length>3)
 const cut={...i,remove:false,region:boxes[0],cut:{visible:true,color:'#aa0088'}}
 const proof=await api('render',{...doc,mode:'cutline',items:[cut]})
 assert.match(proof,/stroke="#aa0088"/)
 const sheetCut=await api('render',{...doc,mode:'sheetCut',items:[cut,{...cut,id:crypto.randomUUID(),x:40}]})
 assert.match(sheetCut,/width="210.0000mm"/)
 assert.equal(sheetCut.match(/<path/g).length,2)
 const visible={...cut,locked:true}
 const hidden={...cut,id:crypto.randomUUID(),x:40,hidden:true}
 for (const mode of ['sheet','sheetCut']) {
   const expected=await api('render',{...doc,mode,items:[visible]})
   const actual=await api('render',{...doc,mode,guides:[{axis:'x',at:105}],items:[visible,hidden]})
   assert.deepEqual(actual,expected)
 }
 const art=await api('render',{...doc,mode:'single',items:[cut]})
 const plain=await api('render',{...doc,mode:'single',items:[{...cut,cut:undefined}]})
 assert.deepEqual(art,plain)
 const enhanced={...i,enhance:{noise:45,sharp:50,graphics:true,radius:1.1,deblur:65},w:50,h:25}
 const previews=await api('render',{...doc,mode:'previews',items:[enhanced,{...enhanced,outline:{width:1,color:'#110088'}}]})
 assert.equal(previews.length,2)
 assert.notEqual(previews[0],previews[1])
 const comparison=await api('render',{...doc,mode:'compare',items:[enhanced]})
 assert.equal(comparison.readUInt32BE(16),2200)
 for(const [mode,target] of [['hd',1920],['fourK',3840]]){
 const output=await api('render',{...doc,mode,items:[enhanced]})
 assert.equal(output.readUInt32BE(16),target)
 assert.equal(output.readUInt32BE(20),target/2)
 py("from PIL import Image;import sys;i=Image.open(sys.stdin.buffer);assert abs(i.width/i.info['dpi'][0]*25.4-50)<.01 and i.getpixel((0,0))[3]==0",output)
 }
 doc.items=[enhanced]
 await api('projects',doc)
 assert.deepEqual(await api('projects?id='+doc.id),doc)
 const book={...doc,sheet:true,pageIndex:1,otherPages:[{items:[i],gap:4}]}
 await api('projects',book)
 assert.deepEqual(await api('projects?id='+doc.id),book)
 const [entry]=await api('projects')
 const trashPath='trash-project?id='+doc.id
 const restorePath='restore-project?id='+doc.id
 await assert.rejects(api(trashPath+'&base=0',{}),/updated/)
 assert.equal((await api('projects')).length,1)
 await api(trashPath+'&base='+entry.revision,{})
 assert.deepEqual(await api('projects'),[])
 const [removed]=await api('projects?trash=1')
 assert.equal(removed.id,doc.id)
 await assert.rejects(api('projects?id='+doc.id),/Trash/)
 await assert.rejects(api('projects',doc),/Trash/)
 await assert.rejects(api(restorePath+'&base='+entry.revision,{}),/updated/)
 await api(restorePath+'&base='+removed.revision,{})
 assert.deepEqual(await api('projects?trash=1'),[])
 assert.deepEqual(await api('projects?id='+doc.id),book)
 await assert.rejects(api('projects?base='+entry.revision,doc),/newer save/)

 doc.items=[i]
 for(const [mode,w,h] of [['single',591,591],['sheet',2480,3508],['preview',850,850]]){
 const out=await api('render',{...doc,mode})
 assert.equal(out.readUInt32BE(16),w)
 assert.equal(out.readUInt32BE(20),h)
 py("from PIL import Image;import sys;i=Image.open(sys.stdin.buffer);assert i.getpixel((0,0))[3]==0 and i.getpixel((i.width//2,i.height//2))==(255,0,0,255) and abs(i.info['dpi'][0]-300)<1",out)
 }

 const paper={width:279.4,height:215.9,margin:8}
 const landscape={...doc,paper}
 const raster=await api('render',{...landscape,mode:'sheet'})
 assert.equal(raster.readUInt32BE(16),3300)
 assert.equal(raster.readUInt32BE(20),2550)
 const vector=await api('render',{...landscape,mode:'sheetCut'})
 assert.match(vector,/width="279.4000mm" height="215.9000mm"/)
 const combined=await api('render',{...landscape,mode:'sheetSvg'})
 assert.match(combined,/<g id="Artwork"><image[^>]+href="data:image\/png;base64,/)
 assert.match(combined,/<g id="CutContour">/)
 assert.doesNotMatch(vector,/data:image/)

 const pdf=await api('render',{...landscape,mode:'sheetPdf',otherPages:[{items:[]}],pageIndex:1})
 const boxesPdf=[...pdf.toString('latin1').matchAll(/\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)/g)]
 assert.equal(boxesPdf.length,2)
 for(const match of boxesPdf){
   assert.ok(Math.abs(Number(match[1])-792)<0.0001)
   assert.ok(Math.abs(Number(match[2])-612)<0.0001)
 }
 const singlePdf=await api('render',{...doc,mode:'singlePdf'})
 const point=singlePdf.toString('latin1').match(/\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)/)
 assert.ok(point)
 for(const size of point.slice(1))assert.ok(Math.abs(Number(size)*25.4/72-50)<.0001)
 await assert.rejects(api('render',{...landscape,mode:'sheetPdf',items:[{...i,x:1}]}),/clearance and margins/)

 const decorated=await api('render',{...landscape,mode:'sheetPdf',pdfOptions:{cutlines:true,registration:true,bleed:1}})
 assert.match(decorated.toString('latin1'),/\/Separation\s+\/CutContour/)
 assert.doesNotMatch(pdf.toString('latin1'),/\/Separation\s+\/CutContour/)
 const closeToEdge={...i,x:30}
 await assert.rejects(api('render',{...doc,mode:'sheetPdf',items:[closeToEdge],pdfOptions:{registration:true}}),/extra space/)
 await assert.rejects(api('render',{...doc,mode:'sheetPdf',items:[closeToEdge],pdfOptions:{bleed:1}}),/extra space/)
 const malformed=await POST(new Request('http://localhost/api/projects',{
   method:'POST',headers:{Origin:'null'},body:'{}'
 }))
 assert.equal(malformed.status,400)

 // Only a fixed number of expensive requests may wait. Cancellation frees their slots.
 const controllers=Array.from({length:14},()=>new AbortController())
 const concurrent=controllers.map(controller=>POST(new Request('http://localhost/api/render',{
   method:'POST',body:JSON.stringify({...doc,mode:'sheetPdf'}),signal:controller.signal
 })))
 try {
   const saturated=await Promise.any(concurrent.map(async job=>{
     const result=await job
     assert.equal(result.status,503)
     assert.match((await result.json()).error,/busy/)
     return result
   }))
   assert.equal(saturated.status,503)
   assert.deepEqual(await api('projects?id='+doc.id),book)
 } finally {
   controllers.forEach(controller=>controller.abort())
   await Promise.allSettled(concurrent)
 }
 assert.equal((await api('render',{...doc,mode:'preview'})).readUInt32BE(16),850)

 await t.test('private workspaces isolate storage and worker assets',async()=>{
   const previous=process.env.STUDIO_ACCOUNTS
   const previousRequired=process.env.STUDIO_REQUIRE_AUTH
   const alice=randomBytes(32).toString('base64url'), bob=randomBytes(32).toString('base64url')
   const digest=token=>createHash('sha256').update(token).digest('hex')
   function endpoint(path,account,token,body){
     const headers=account ? {Authorization:'Basic '+Buffer.from(account+':'+token).toString('base64')} : {}
     return (body?POST:GET)(new Request('http://localhost/api/'+path,{
       method:body?'POST':'GET',headers,body:body&&Buffer.isBuffer(body)?body:body?JSON.stringify(body):undefined
     }))
   }
   try{
     delete process.env.STUDIO_ACCOUNTS
     process.env.STUDIO_REQUIRE_AUTH='1'
     assert.equal((await endpoint('projects')).status,503)
     assert.equal(health().status,503)
     process.env.STUDIO_ACCOUNTS='{}'
     assert.equal((await endpoint('projects')).status,503)
     const accounts={alice:digest(alice),bob:digest(bob)}
     process.env.STUDIO_ACCOUNTS=JSON.stringify(accounts)
     const ready=health()
     assert.equal(ready.status,200)
     assert.equal(ready.headers.get('cache-control'),'no-store')
     assert.deepEqual(await ready.json(),{status:'ready'})
     writeFileSync(temp+'/data/workspaces/account-jammed','blocked directory')
     process.env.STUDIO_ACCOUNTS=JSON.stringify({...accounts,jammed:digest(randomBytes(32).toString('base64url'))})
     const unavailable=health()
     assert.equal(unavailable.status,503)
     assert.deepEqual(await unavailable.json(),{status:'unavailable'})
     process.env.STUDIO_ACCOUNTS=JSON.stringify(accounts)
     const denied=await endpoint('projects')
     assert.equal(denied.status,401)
     assert.match(denied.headers.get('www-authenticate'),/^Basic/)
     assert.equal((await endpoint('projects','bob',alice)).status,401)
     assert.equal((await endpoint('projects',null,null,doc)).status,401)
     assert.deepEqual(await (await endpoint('projects','alice',alice)).json(),[])
     assert.equal((await endpoint('assets?id='+a.id,'alice',alice)).status,400)

     const upload=await endpoint('assets','alice',alice,png)
     assert.equal(upload.status,200)
     const asset=await upload.json()
     const aliceDoc={...doc,name:'Alice project',items:[{...i,asset}]}
     assert.equal((await endpoint('projects','alice',alice,aliceDoc)).status,200)
     const bobDoc={...doc,name:'Bob project',items:[]}
     assert.equal((await endpoint('projects','bob',bob,bobDoc)).status,200)
     const aliceProject=await endpoint('projects?id='+doc.id,'alice',alice)
     assert.equal(aliceProject.headers.get('cache-control'),'private, no-store')
     assert.deepEqual(await aliceProject.json(),aliceDoc)
     assert.deepEqual(await (await endpoint('projects?id='+doc.id,'bob',bob)).json(),bobDoc)
     const original=await endpoint('assets?id='+asset.id,'alice',alice)
     assert.equal(original.status,200)
     assert.equal(original.headers.get('cache-control'),'private, no-store')
     assert.equal((await endpoint('assets?id='+asset.id,'bob',bob)).status,400)
     assert.equal((await endpoint('render','alice',alice,{...aliceDoc,mode:'single'})).status,200)
     assert.equal((await endpoint('render','bob',bob,{...aliceDoc,mode:'single'})).status,400)

     assert.equal((await endpoint('drafts?id='+key+'&seq=1','alice',alice,aliceDoc)).status,200)
     assert.equal((await endpoint('drafts?id='+key,'bob',bob)).status,400)
     assert.equal((await endpoint('trash-project?id='+doc.id+'&base=0','bob',bob,{})).status,200)
     assert.equal((await endpoint('projects?id='+doc.id,'bob',bob)).status,400)
     assert.equal((await endpoint('projects?id='+doc.id,'alice',alice)).status,200)
     assert.deepEqual(await (await endpoint('versions?id='+doc.id,'alice',alice)).json(),[])
     assert.equal((await (await endpoint('versions?id='+doc.id,'bob',bob)).json()).length,1)
   } finally {
     if(previous===undefined) delete process.env.STUDIO_ACCOUNTS
     else process.env.STUDIO_ACCOUNTS=previous
     if(previousRequired===undefined) delete process.env.STUDIO_REQUIRE_AUTH
     else process.env.STUDIO_REQUIRE_AUTH=previousRequired
   }
 })
 }finally{process.chdir(root);rmSync(temp,{recursive:true,force:true})}
})

