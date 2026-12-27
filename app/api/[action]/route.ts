import {DatabaseSync} from 'node:sqlite'
import {ImageWorkerUnavailable,processImage} from '../../imageWorker'
import {mkdirSync,readFileSync,writeFileSync,unlinkSync} from 'node:fs'
import {tmpdir} from 'node:os'
import sharp from 'sharp'
import {resolve} from 'node:path'
import {workspaceAccess,workspaceDirectory} from '../../workspaceAccess'
import {z} from 'zod'
import {fits} from '../../packing'
import {pagesOf} from '../../pages'
import {project,asset,design,defaultPaper,pdfOptionsSchema} from '../../model'

const serverless=!!(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME ||
 process.env.LAMBDA_TASK_ROOT || process.cwd()==='/var/task')
// One location for SQLite, original bytes, previews and the worker's cwd.
const storageRoot=resolve(process.env.STUDIO_DATA || (serverless ? resolve(tmpdir(),'stickup-studio') : 'data'))

async function importImage(dir:string,id:string,body:Buffer,signal:AbortSignal){
 if(!serverless)return JSON.parse((await processImage('upload',id,dir,signal)).toString())
 const image=sharp(body,{limitInputPixels:16_000_000})
 const meta=await image.metadata()
 if(!['png','jpeg','webp'].includes(meta.format) || (meta.pages??1)>1 ||
    Math.max(meta.width,meta.height)>8000)throw Error('Unsupported image')
 const {data,info}=await image.autoOrient().toColourspace('srgb').ensureAlpha().raw().toBuffer({resolveWithObject:true})
 let alpha=false
 for(let i=3;i<data.length;i+=4){
   if(data[i]<255){alpha=true;break}
 }
 const {width,height,channels}=info
 await sharp(data,{raw:{width,height,channels}}).png().toFile(resolve(dir,id+'.png'))
 return {w:width,h:height,alpha}
}
function database(dir:string){
 mkdirSync(dir,{recursive:true})
 const db=new DatabaseSync(resolve(dir,'studio.db'))
 db.exec('CREATE TABLE IF NOT EXISTS projects(id TEXT PRIMARY KEY,name TEXT,doc TEXT)')
 db.exec(`
   CREATE TABLE IF NOT EXISTS drafts(id TEXT PRIMARY KEY, seq INTEGER NOT NULL, updated INTEGER NOT NULL, doc TEXT);
   CREATE TABLE IF NOT EXISTS versions(id INTEGER PRIMARY KEY AUTOINCREMENT, project TEXT NOT NULL, archived INTEGER NOT NULL, doc TEXT NOT NULL);
   CREATE TABLE IF NOT EXISTS project_trash(id TEXT PRIMARY KEY, removed INTEGER NOT NULL);
   CREATE INDEX IF NOT EXISTS project_versions ON versions(project,id);
 `)
 return db
}
function sequence(url:URL,key='seq'){
 const value=url.searchParams.get(key)
 if(!value || !/^\d+$/.test(value)) throw Error('Missing sequence')
 return z.int().nonnegative().parse(Number(value))
}

// A null payload is a watermark. A delayed older request cannot revive a cleared draft.
function storeDraft(db:DatabaseSync,id:string,seq:number,doc:string|null){
 return db.prepare(`INSERT INTO drafts VALUES (?,?,?,?)
   ON CONFLICT(id) DO UPDATE SET seq=excluded.seq,updated=excluded.updated,doc=excluded.doc
   WHERE drafts.seq < excluded.seq`).run(id,seq,Date.now(),doc)
}
function current(db:DatabaseSync,id:string){
 return db.prepare(`SELECT doc,COALESCE((SELECT MAX(id) FROM versions WHERE project=projects.id),0) AS revision
   FROM projects WHERE id=?`).get(id)
}

function error(error:string){return Response.json({error},{status:400})}
function png(bytes:Buffer){return new Response(new Uint8Array(bytes),{headers:{'Content-Type':'image/png'}})}
async function readWorkspace(req:Request,dir:string){
 const url=new URL(req.url),action=url.pathname.split('/').filter(Boolean).at(-1),id=url.searchParams.get('id')
 try{
 if(id)z.uuid().parse(id)
 if(action==='assets'&&id)return png(readFileSync(resolve(dir,id+'.png')))
 if(!['projects','drafts','versions'].includes(action??''))return error('Unknown route')
 const db=database(dir)
 try{
   if(action==='drafts'){
     if(!id)return Response.json(db.prepare(`SELECT id,seq,updated,json_extract(doc,'$.name') AS name,
       1+COALESCE(json_array_length(doc,'$.otherPages'),0) AS pages FROM drafts
       WHERE doc IS NOT NULL ORDER BY updated DESC`).all())
     const row=db.prepare('SELECT doc FROM drafts WHERE id=? AND doc IS NOT NULL').get(id)
     return row?Response.json(JSON.parse(String(row.doc))):error('Draft unavailable')
   }
   if(action==='versions'){
     if(!id)return error('Choose a project')
     if(!url.searchParams.has('version'))return Response.json(db.prepare(`SELECT id,archived,json_extract(doc,'$.name') AS name,
       1+COALESCE(json_array_length(doc,'$.otherPages'),0) AS pages FROM versions WHERE project=? ORDER BY id DESC`).all(id))
     const row=db.prepare('SELECT doc FROM versions WHERE project=? AND id=?').get(id,sequence(url,'version'))
     return row?Response.json(JSON.parse(String(row.doc))):error('Version unavailable')
   }
   if(!id){
     if(url.searchParams.get('trash')==='1')return Response.json(db.prepare(
       `SELECT projects.id,name,removed,
       (SELECT MAX(id) FROM versions WHERE project=projects.id) AS revision
       FROM projects JOIN project_trash ON project_trash.id=projects.id ORDER BY removed DESC`
     ).all())
     return Response.json(db.prepare(`SELECT id,name,
       COALESCE((SELECT MAX(id) FROM versions WHERE project=projects.id),0) AS revision
       FROM projects WHERE id NOT IN (SELECT id FROM project_trash) ORDER BY rowid DESC`).all())
   }
   if(db.prepare('SELECT id FROM project_trash WHERE id=?').get(id))return error('Project is in Trash.')
   const row=current(db,id)
   return row?Response.json(JSON.parse(String(row.doc)),{headers:{'X-Revision':String(row.revision)}}):error('Project unavailable')
 }finally{db.close()}
 }catch{return error('File or project unavailable')}
}
async function readBody(req:Request, limit:number) {
 const reader=req.body?.getReader()
 if(!reader)return Buffer.alloc(0)
 const chunks:Uint8Array[]=[]
 let size=0
 try{
   for(;;){
     const chunk=await reader.read()
     if(chunk.done)return Buffer.concat(chunks,size)
     size+=chunk.value.byteLength
     if(size>limit){
       void reader.cancel().catch(()=>{})
       return null
     }
     chunks.push(chunk.value)
   }
 }finally{reader.releaseLock()}
}

async function writeWorkspace(req:Request,dir:string){
 if(req.headers.get('sec-fetch-site')==='cross-site')return error('Invalid origin')
 const url=new URL(req.url),action=url.pathname.split('/').filter(Boolean).at(-1)
 const origin=req.headers.get('origin')
 if(origin&&origin!==url.origin){
   try {
     const source=new URL(origin)
     if(!['http:','https:'].includes(source.protocol)||source.host!==req.headers.get('host'))return error('Invalid origin')
   } catch {return error('Invalid origin')}
 }
 const max=action==='assets'?10485760:2097152
 const sizeError=action==='assets'?'Image file is over 10 MB.':'Project request is over 2 MB.'
 if(Number(req.headers.get('content-length'))>max)return error(sizeError)
 try{
 const body=await readBody(req,max)
 if(!body)return error(sizeError)
 if(!body.length)return error('Missing request body')
 if(action==='assets'){
 mkdirSync(dir,{recursive:true})
 const id=crypto.randomUUID(),path=resolve(dir,id+'.original')
 writeFileSync(path,body,{flag:'wx'})
 try{
   return Response.json(asset.parse({id,bytes:body.length,...await importImage(dir,id,body,req.signal)}))
 }catch(cause){
   for(const file of [path,resolve(dir,id+'.png')]){
     try{unlinkSync(file)}catch(cleanup){
       if((cleanup as NodeJS.ErrnoException).code!=='ENOENT')console.error(cleanup)
     }
   }
   if(cause instanceof ImageWorkerUnavailable)throw cause
   if(['EROFS','EACCES','ENOSPC'].includes((cause as NodeJS.ErrnoException)?.code??''))throw cause
   console.error('Image import failed',cause)
   return error('Use a valid PNG, JPEG or WebP up to 16 MP and 8000 px per side.')
 }
 }
 const raw=JSON.parse(body.toString())
 if(action==='design'){
   const spec=design.parse(raw)
   mkdirSync(dir,{recursive:true})
   return png(await processImage('design',JSON.stringify(spec),dir,req.signal))
 }
 if(action==='drafts'||action==='discard'||action==='clear'){
   const id=z.uuid().parse(url.searchParams.get('id')),seq=sequence(url)
   const json=action==='drafts'?JSON.stringify(project.parse(raw)):null
   const db=database(dir)
   try{
     if(action==='discard'){
       const result=db.prepare('UPDATE drafts SET doc=NULL WHERE id=? AND seq=? AND doc IS NOT NULL').run(id,seq)
       if(!result.changes)return error('Draft has changed. Reopen the library before removing it.')
       return Response.json({discarded:true})
     }
     const result=storeDraft(db,id,seq,json)
     return Response.json({written:!!result.changes})
   }finally{db.close()}
 }
 if(action==='trash-project'||action==='restore-project'){
   const id=z.uuid().parse(url.searchParams.get('id'))
   const db=database(dir)
   try{
     db.exec('BEGIN IMMEDIATE')
     const previous=current(db,id)
     const trashed=db.prepare('SELECT id FROM project_trash WHERE id=?').get(id)
     if(!previous || (action==='trash-project' ? !!trashed : !trashed)){
       return Response.json({error:'The library changed. Reopen it and try again.'},{status:409})
     }
     if(sequence(url,'base')!==Number(previous.revision)){
       return Response.json({error:'This project was updated. Reopen the library and try again.'},{status:409})
     }
     if(action==='trash-project'){
       // Advance the save revision so stale tabs still conflict after restoration.
       db.prepare('INSERT INTO versions(project,archived,doc) VALUES (?,?,?)').run(id,Date.now(),previous.doc)
       db.prepare('INSERT INTO project_trash VALUES (?,?)').run(id,Date.now())
     }else{
       db.prepare('DELETE FROM project_trash WHERE id=?').run(id)
     }
     db.exec('COMMIT')
     return Response.json({id})
   }finally{db.close()}
 }
 const doc=project.parse(raw)
 if(action==='projects'){
   const db=database(dir)
   try{
     db.exec('BEGIN IMMEDIATE')
     if(db.prepare('SELECT id FROM project_trash WHERE id=?').get(doc.id)){
       return Response.json({error:'This project is in Trash. Restore it from the library or save your edits as a copy.'},{status:409})
     }
     const previous=current(db,doc.id)
     if(url.searchParams.has('base') && sequence(url,'base')!==Number(previous?.revision??0)){
       db.exec('ROLLBACK')
       return Response.json({error:'A newer save exists. Use Save a copy in Open project to keep your edits.'},{status:409})
     }
     const json=JSON.stringify(doc)
     let revision=Number(previous?.revision??0)
     if(previous && previous.doc!==json){
       revision=Number(db.prepare('INSERT INTO versions(project,archived,doc) VALUES (?,?,?)')
         .run(doc.id,Date.now(),previous.doc).lastInsertRowid)
     }
     db.prepare('INSERT OR REPLACE INTO projects VALUES (?,?,?)').run(doc.id,doc.name,json)
     if(url.searchParams.has('draft'))storeDraft(db,z.uuid().parse(url.searchParams.get('draft')),sequence(url),null)
     db.exec('COMMIT')
     return Response.json({id:doc.id,revision})
   }finally{db.close()}
 }
 if(action==='render'&&(doc.items.length||raw.mode==='sheetPdf')){
 const mode=z.enum(['single','hd','fourK','compare','sheet','preview','previews','detect','cutline','sheetCut','stickerSvg','sheetSvg','singlePdf','sheetPdf']).parse(raw.mode)
 if(mode==='sheet'||mode==='sheetCut'||mode==='sheetSvg'){
   doc.items=doc.items.filter(i=>!i.hidden)
   if(!doc.items.length)return error('Show a layer before exporting this page.')
 }
 const pdfOptions=mode==='sheetPdf'?pdfOptionsSchema.parse(raw.pdfOptions??{}):undefined
 if(pdfOptions){
   const pages=pagesOf(doc)
   const paper=doc.paper??defaultPaper
   const width=Math.round(paper.width*doc.ppi/25.4),height=Math.round(paper.height*doc.ppi/25.4)
   if(width*height>40_000_000 || width*height*pages.length>60_000_000){
     return error('PDF exceeds the print size limit. Lower the target PPI or export fewer pages.')
   }
   const bleed=pdfOptions.bleed??0
   const clearance={...paper,margin:Math.max(paper.margin,pdfOptions.registration?6:0)}
   for(const [index,page] of pages.entries()){
     const visible=page.items.filter(item=>!item.hidden).map(item=>bleed
       ? {...item,cut:{visible:false,color:'#ff0088',...item.cut,offset:(item.cut?.offset??0)+bleed}}
       : item)
     if(visible.some(item=>!fits(item,visible,page.gap??3,clearance))){
       return error('Check sticker clearance and margins on page '+(index+1)+'. Bleed and registration marks need extra space.')
     }
   }
 }
 if(mode==='previews'&&doc.items.length>8)return error('Preview batch too large')
 const result=await processImage(mode,JSON.stringify({...doc,pdfOptions}),dir,req.signal)
 if(mode==='singlePdf'||mode==='sheetPdf')return new Response(new Uint8Array(result),{headers:{'Content-Type':'application/pdf','Content-Disposition':'attachment; filename="stickers.pdf"'}})
 if(mode==='detect'||mode==='previews')return Response.json(JSON.parse(result.toString()))
 if(mode==='cutline'||mode==='sheetCut'||mode==='stickerSvg'||mode==='sheetSvg')return new Response(result.toString(),{headers:{'Content-Type':'image/svg+xml','Content-Disposition':'attachment; filename="cutline.svg"'}})
 return png(result)
 }
 }catch(e){
 if(e instanceof ImageWorkerUnavailable)return Response.json({error:e.message},{status:e.status})
 if(['projects','drafts','clear','discard','trash-project','restore-project'].includes(action??''))return error('Local write failed. Check project data and available storage.')
 if(action==='render')return error('Check project values, source files and output dimensions (40 MP maximum).')
 if(action==='design')return error(e instanceof Error?e.message:'Design could not be rendered. Check project values, source files and output dimensions (40 MP maximum).')
 if(action==='assets'){
   console.error('Upload storage failed',e)
   return Response.json({error:'The server could not store the image. Check storage permissions and free space.'},{status:503})
 }
 return error('Unknown action')}
 return error('Unknown action')
}


async function accessWorkspace(req:Request, handler:(req:Request,dir:string)=>Promise<Response>) {
 const access=workspaceAccess(req)
 if('response' in access)return access.response
 const response=await handler(req,workspaceDirectory(storageRoot,access.account))
 if(access.account!==null)response.headers.set('Cache-Control','private, no-store')
 return response
}

export function GET(req:Request) {
 return accessWorkspace(req,readWorkspace)
}

export function POST(req:Request) {
 return accessWorkspace(req,writeWorkspace)
}
