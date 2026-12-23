import {useEffect,useState,useRef} from 'react'
import type {Item,Project} from './model'
export async function request(action:string,body?:File|object){
 const res=await fetch('/api/'+action,body?{method:'POST',body:body instanceof File?body:JSON.stringify(body)}:{})
 if(!res.ok)throw Error((await res.json()).error)
 return res
}
type Tool='Move'|'Erase'|'Restore'
export default function Surface({doc,i,scale,selected,select,update,tool,radius,original,fail}:{
 doc:Project,i:Item,scale:number,selected:boolean,select:()=>void,update:(v:Item)=>void,tool:Tool,radius:number,original:boolean,fail:(s:string)=>void
}){
 const [draft,set]=useState<Item>()
 const drag=useRef<{x:number,y:number,resize:boolean}|null>(null)
 const [preview,show]=useState('')
 const {x,y,angle,id,...settings}=i
 const key=JSON.stringify(settings)
 const base='/api/assets?id='+i.asset.id
 const edited=i.remove||i.border||i.strokes.length||i.crop.some(Boolean)
 const data=JSON.stringify({...doc,items:[{...i,x:0,y:0,angle:0}],mode:'preview'})
 const latest=useRef(data)
 useEffect(()=>{latest.current=data},[data])
 useEffect(()=>{
 if(!edited)return
 let stale=false,url=''
 const timer=setTimeout(async()=>{
 try{
 const blob=await (await request('render',JSON.parse(latest.current))).blob()
 if(!stale){url=URL.createObjectURL(blob);show(url)}
 }catch{if(!stale)fail('Preview unavailable. Check Python and image size.')}
 },150)
 return ()=>{stale=true;clearTimeout(timer);if(url)URL.revokeObjectURL(url)}
 },[key,edited,fail])
 const a=draft||i,brush=tool!=='Move'&&selected
 const width=(a.w+2*a.border)*scale,height=(a.h+2*a.border)*scale
 function paint(e:React.PointerEvent,first:boolean){
 const bounds=e.currentTarget.getBoundingClientRect(),dx=e.clientX-bounds.left-bounds.width/2,dy=e.clientY-bounds.top-bounds.height/2
 const r=-angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r),[l,t,right,b]=i.crop
 const clamp=(v:number)=>Math.max(0,Math.min(1,v))
 const point:[number,number]=[l+clamp(.5+(dx*c-dy*s)/scale/i.w)*(1-l-right),t+clamp(.5+(dx*s+dy*c)/scale/i.h)*(1-t-b)]
 const points=first?[]:draft?.strokes.at(-1)?.points||[]
 set({...i,strokes:[...i.strokes,{restore:tool==='Restore',radius:radius/100,points:[...points,point]}]})
 }
 return <div role="button" tabIndex={0} aria-label={'Select sticker '+id.slice(0,4)} className={'object '+(selected?'selected':'')} style={{width,height,left:doc.sheet?a.x*scale:'50%',top:doc.sheet?a.y*scale:'50%',transform:'translate(-50%,-50%) rotate('+angle+'deg)',cursor:brush?'crosshair':'move'}}
 onKeyDown={e=>{if(e.key==='Enter')select()}}
 onPointerDown={e=>{select();e.currentTarget.setPointerCapture(e.pointerId);drag.current={x:e.clientX,y:e.clientY,resize:(e.target as HTMLElement).tagName==='I'};if(tool!=='Move')paint(e,true)}}
 onPointerMove={e=>{
 const d=drag.current;if(!d)return
 if(tool!=='Move')return paint(e,false)
 const dx=(e.clientX-d.x)/scale,dy=(e.clientY-d.y)/scale
 if(d.resize){
 const r=angle*Math.PI/180,f=Math.max(1/i.w,1/i.h,Math.min(500/i.w,500/i.h,1+2*(dx*Math.cos(r)+dy*Math.sin(r))/i.w))
 set({...i,w:i.w*f,h:i.h*f})
 }else if(doc.sheet)set({...i,x:Math.max(0,Math.min(210,x+dx)),y:Math.max(0,Math.min(297,y+dy))})
 }}
 onPointerCancel={()=>{drag.current=null;set(undefined)}} onPointerUp={()=>{drag.current=null;if(draft)update(draft);set(undefined)}}>
 <img draggable={false} alt="Sticker artwork" src={original||!edited?base:preview||base}/>
 {selected&&!brush&&<><b/><b/><b/><i title="Drag to resize"/></>}
 </div>
}
