import type {Item, Project} from './model'
import {request} from './apiClient'

type Entry = {
  doc: Project
  resolve: (result:Blob)=>void
  reject: (error:unknown)=>void
}

const pending: Entry[] = []
let timer: ReturnType<typeof setTimeout> | undefined

// Coalesce canvas updates so a batch edit does not launch a worker per sticker.
const prepared = new Map<string,Blob>()

// The canvas reflects the artwork and brush overlay together in CSS.
function canvasItem(item:Item) {
  return {...item,x:0,y:0,angle:0,flipX:undefined,flipY:undefined}
}

function previewKey(item:Item) {
  return JSON.stringify(canvasItem(item))
}

export function preview(doc:Project): Promise<Blob> {
  const key = previewKey(doc.items[0])
  const cached = prepared.get(key)
  if(cached) return Promise.resolve(cached)
  return renderPreview({...doc,items:[canvasItem(doc.items[0])]})
}

export async function prepareBatch(doc:Project, targets:Item[], report:(done:number)=>void){
  prepared.clear()
  let done = 0
  const size = Math.min(6,Math.max(1,Math.ceil(targets.length/4)))
  for(let offset=0;offset<targets.length;offset+=size){
    const chunk = targets.slice(offset,offset+size)
    const images = await Promise.all(chunk.map(item=>renderPreview({
      ...doc,items:[canvasItem(item)]
    })))
    for(const [index,blob] of images.entries()){
      prepared.set(previewKey(chunk[index]),blob)
      report(++done)
      await new Promise(resolve=>setTimeout(resolve,35))
    }
  }
}

function renderPreview(doc:Project): Promise<Blob> {
  return new Promise((resolve,reject)=>{
    pending.push({doc, resolve, reject})
    if (!timer) timer=setTimeout(flush,30)
  })
}

async function flush(){
  timer=undefined
  const entries=pending.splice(0)
  while(entries.length){
    const group=entries.splice(0,8)
    const first=group[0].doc
    try {
      const body={...first,mode:'previews',items:group.map(entry=>entry.doc.items[0])}
      if(group.length===1 || JSON.stringify(body).length>1900000){
        for(const entry of group){
          entry.resolve(await (await request('render',{...entry.doc,mode:'preview'})).blob())
        }
        continue
      }
      const images:string[]=await (await request('render',body)).json()
      group.forEach(({resolve},index)=>{
        const bytes=Uint8Array.from(atob(images[index]),letter=>letter.charCodeAt(0))
        resolve(new Blob([bytes],{type:'image/png'}))
      })
    } catch(error){
      group.forEach(entry=>entry.reject(error))
    }
  }
}
