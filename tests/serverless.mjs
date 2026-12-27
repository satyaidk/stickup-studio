import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,writeFileSync,rmSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import sharp from 'sharp'
import ts from 'typescript'

test('serverless upload and retrieval share writable storage without Python',async()=>{
 const root=process.cwd(),temp=mkdtempSync(resolve('test-upload-'))
 const env={...process.env}
 try{
  mkdirSync(temp+'/api/action',{recursive:true})
  for(const [source,target] of [['model','model'],['packing','packing'],['pages','pages'],['imageWorker','imageWorker'],['workspaceAccess','workspaceAccess'],['studioStorage','studioStorage'],['api/[action]/route','api/action/route']]){
   const js=ts.transpileModule(readFileSync('app/'+source+'.ts','utf8'),{compilerOptions:{
    module:ts.ModuleKind.CommonJS,rewriteRelativeImportExtensions:true,target:ts.ScriptTarget.ES2022,esModuleInterop:true
   }}).outputText
   writeFileSync(temp+'/'+target+'.cjs',js)
  }
  for(const name of ['model','packing','pages','imageWorker','workspaceAccess','studioStorage'])writeFileSync(temp+'/'+name+'.js',"module.exports=require('./"+name+".cjs')")
  delete process.env.STUDIO_DATA
  Object.assign(process.env,{VERCEL:'1',TMPDIR:temp,TEMP:temp,TMP:temp,STUDIO_PYTHON:'missing-python'})
  if(process.platform==='linux')process.chdir('/sys')
  const {POST,GET}=await import(pathToFileURL(temp+'/api/action/route.cjs'))
  const url='http://localhost/api/assets'
  for(const [width,height,format] of [[720,1280,'jpeg'],[853,1280,'png'],[320,240,'webp']]){
   const body=await sharp({create:{width,height,channels:4,background:'#ff000080'}}).toFormat(format).toBuffer()
   const res=await POST(new Request(url,{method:'POST',body}))
   const asset=await res.json()
   assert.equal(res.status,200,JSON.stringify(asset))
   assert.deepEqual([asset.w,asset.h,asset.alpha],[width,height,format!=='jpeg'])
   assert.deepEqual(readFileSync(resolve(temp,'stickup-studio',asset.id+'.original')),body)
   const png=await GET(new Request(url+'?id='+asset.id))
   assert.equal((await sharp(await png.arrayBuffer()).metadata()).format,'png')
  }
  assert.equal((await GET(new Request('http://localhost/api/drafts'))).status,200)
 }finally{
  process.chdir(root)
  process.env=env
  rmSync(temp,{recursive:true,force:true})
 }
})
