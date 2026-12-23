import {DatabaseSync} from 'node:sqlite'
import {spawnSync} from 'node:child_process'
import {mkdirSync,readFileSync,writeFileSync,unlinkSync} from 'node:fs'
import {resolve} from 'node:path'
import {z} from 'zod'
import {project,asset} from '../../model'

const dir=resolve(process.env.STUDIO_DATA || 'data')
function database(){
 mkdirSync(dir,{recursive:true})
 const db=new DatabaseSync(resolve(dir,'studio.db'))
 db.exec('CREATE TABLE IF NOT EXISTS projects(id TEXT PRIMARY KEY,name TEXT,doc TEXT)')
 return db
}
function error(error:string){return Response.json({error},{status:400})}
function png(bytes:Buffer){return new Response(new Uint8Array(bytes),{headers:{'Content-Type':'image/png'}})}
function processImage(action:string,input:string){
 const child=spawnSync(process.env.STUDIO_PYTHON||'python',[resolve('../../services/image-service/worker.py'),action],{cwd:dir,input,timeout:45000,maxBuffer:100*1024*1024,windowsHide:true})
 if(child.status!==0)throw new Error('Processing failed')
 return child.stdout
}
export async function GET(req:Request){
 const url=new URL(req.url),id=url.searchParams.get('id')
 try{
 if(id)z.uuid().parse(id)
 if(url.pathname.endsWith('/assets')&&id)return png(readFileSync(resolve(dir,id+'.png')))
 if(!url.pathname.endsWith('/projects'))return error('Unknown route')
 const db=database()
 try{
 return Response.json(id?JSON.parse(String(db.prepare('SELECT doc FROM projects WHERE id=?').get(id)?.doc)):db.prepare('SELECT id,name FROM projects ORDER BY rowid DESC').all())
 }finally{db.close()}
 }catch{return error('File or project unavailable')}
}
export async function POST(req:Request){
 const url=new URL(req.url),action=url.pathname.split('/').pop()
 if(req.headers.get('origin')&&req.headers.get('origin')!==url.origin&&new URL(req.headers.get('origin')!).host!==req.headers.get('host'))return error('Invalid origin')
 const max=action==='assets'?10485760:2097152
 if(!Number(req.headers.get('content-length'))||Number(req.headers.get('content-length'))>max)return error('File or project too large')
 try{
 const body=Buffer.from(await req.arrayBuffer())
 if(body.length>max)return error('Size limit exceeded')
 if(action==='assets'){
 mkdirSync(dir,{recursive:true})
 const id=crypto.randomUUID(),path=resolve(dir,id+'.original')
 writeFileSync(path,body,{flag:'wx'})
 try{return Response.json(asset.parse({id,bytes:body.length,...JSON.parse(processImage('upload',id).toString())}))}
 catch{unlinkSync(path);return error('Use a valid RGB, grayscale or palette PNG, JPEG or WebP up to 16 MP and 8000 px per side. Check Python setup.')}
 }
 const raw=JSON.parse(body.toString()),doc=project.parse(raw)
 if(action==='projects'){
 const db=database()
 try{db.prepare('INSERT OR REPLACE INTO projects VALUES (?,?,?)').run(doc.id,doc.name,JSON.stringify(doc))}finally{db.close()}
 return Response.json({id:doc.id})
 }
 if(action==='render'&&doc.items.length){
 const mode=z.enum(['single','hd','fourK','compare','sheet','preview','previews','detect','cutline','sheetCut']).parse(raw.mode)
 if(mode==='previews'&&doc.items.length>8)return error('Preview batch too large')
 const result=processImage(mode,JSON.stringify(doc))
 if(mode==='detect'||mode==='previews')return Response.json(JSON.parse(result.toString()))
 if(mode==='cutline'||mode==='sheetCut')return new Response(result.toString(),{headers:{'Content-Type':'image/svg+xml','Content-Disposition':'attachment; filename="cutline.svg"'}})
 return png(result)
 }
 }catch{return error('Check project values, source files and output dimensions (40 MP maximum).')}
 return error('Unknown action')
}

