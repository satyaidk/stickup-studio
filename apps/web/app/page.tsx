'use client'
import {useRef,useState,useEffect} from 'react'
import {Sticker,Upload,Undo2,Redo2,Download,FolderOpen,Save,CircleHelp,MousePointer2,Crop,Layers,Blend,ScanLine,Minus,Plus,Copy,Trash2,ArrowUp,ArrowDown,File,Grid2X2,SlidersHorizontal,ImagePlus,X,Printer,SquareDashed} from 'lucide-react'
import {asset,project,quality,createItem,type Project,type Item} from './model'
import Surface,{request} from './Surface'
import Flower from './Flower'

function Field({label,value,on,min=0,max=500}:{label:string,value:number,on:(x:number)=>void,min?:number,max?:number}){
 return <label>{label}<input type="number" step="any" min={min} max={max} key={value} defaultValue={+value.toFixed(2)} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}} onBlur={e=>{const n=e.target.valueAsNumber;if(n>=min&&n<=max&&n!==+value.toFixed(2))on(n);else e.target.value=String(+value.toFixed(2))}}/></label>
}
const initial:Project={id:'',version:1,name:'Untitled project',sheet:false,ppi:300,items:[]}
const tools=[['Select',MousePointer2],['Upload',Upload],['Crop',Crop],['Mask',Blend],['Outline',ScanLine],['Layers',Layers]] as const
export default function Studio(){
 const [doc,put]=useState(initial),[past,back]=useState<Project[]>([]),[future,forward]=useState<Project[]>([])
 const [selection,pick]=useState(''),[panel,tab]=useState('Select'),[zoom,Z]=useState(1),[busy,wait]=useState(''),[msg,fail]=useState('')
 const [modal,open]=useState(''),[list,projects]=useState<{id:string,name:string}[]>([]),[saved,mark]=useState<Project>()
 const [tool,brush]=useState<'Move'|'Erase'|'Restore'>('Move'),[radius,size]=useState(4),[original,compare]=useState(false)
 const [space,measure]=useState([700,650]),[unit,units]=useState(1)
 const file=useRef<HTMLInputElement>(null),stage=useRef<HTMLDivElement>(null)
 const {items,sheet,ppi}=doc,i=items.find(a=>a.id===selection)||items.at(-1),k=i?items.indexOf(i):-1
 const scale=zoom*Math.min((space[0]-90)/(sheet?210:i?Math.hypot(i.w+2*i.border,i.h+2*i.border):100),(space[1]-90)/(sheet?297:i?Math.hypot(i.w+2*i.border,i.h+2*i.border):100))
 useEffect(()=>{const o=new ResizeObserver(([e])=>measure([e.contentRect.width,e.contentRect.height]));o.observe(stage.current!);return ()=>o.disconnect()},[])
 function change(p:Partial<Project>){
 const next=project.safeParse({...doc,id:doc.id||crypto.randomUUID(),...p})
 if(!next.success)return fail('Check dimensions (1–500 mm), name and layer count (maximum 50).')
 back([...past.slice(-59),doc]);forward([]);put(next.data);fail('')
 }
 function edit(v:Partial<Item>,a=i){change({items:items.map(b=>b===a?{...b,...v}:b)})}
 function undo(){if(past.length){forward([doc,...future]);put(past.at(-1)!);back(past.slice(0,-1))}}
 function redo(){if(future.length){back([...past,doc]);put(future[0]);forward(future.slice(1))}}
 function choose(p:string){brush('Move');compare(false);tab(p)}
 function add(a:Item){change({items:[...items,a],sheet:sheet||!!items.length});pick(a.id);choose('Select')}
 function duplicate(){if(i)add({...i,id:crypto.randomUUID(),x:i.x+6,y:i.y+6})}
 function remove(){if(i)change({items:items.filter(a=>a!==i)})}
 function layer(n:number){const copy=items.slice();copy.splice(k,1);copy.splice(n,0,i!);change({items:copy})}
 async function run(label:string,task:()=>Promise<void>){
 wait(label);fail('');try{await task()}catch(e){fail(e instanceof Error?e.message:'Try again')}finally{wait('')}
 }
 function upload(f?:File){if(f)run('Importing image',async()=>{
 if(f.size>10485760)throw Error('Choose an image under 10 MB')
 add(createItem(asset.parse(await (await request('assets',f)).json())))
 })}
 function save(){run('Saving',async()=>{const d={...doc,id:doc.id||crypto.randomUUID()};await request('projects',d);put(d);mark(d)})}
 function library(){run('Opening',async()=>{projects(await (await request('projects')).json());open('Open project')})}
 function download(all:boolean){run('Rendering PNG',async()=>{
 const blob=await (await request('render',{...doc,mode:all?'sheet':'single',items:all?items:[i]})).blob()
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=doc.name+(all?'-A4':'')+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);open('')
 })}
 useEffect(()=>{
 function key(e:KeyboardEvent){
 if(e.key==='Escape')open('')
 if(busy||modal||e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement)return
 if(e.ctrlKey||e.metaKey){
 const action=({z:e.shiftKey?redo:undo,y:redo,d:duplicate,s:save} as Record<string,()=>void>)[e.key.toLowerCase()]
 if(action){e.preventDefault();action()}
 }else if(e.key==='Delete')remove()
 }
 window.addEventListener('keydown',key);return ()=>window.removeEventListener('keydown',key)
 })
 const q=i?quality(i):0
 const warning=items.some(a=>quality(a)<ppi)
 const mode=<div className="mode"><button className={!sheet?'active':''} onClick={()=>change({sheet:false})}><Sticker/>Single</button><button className={sheet?'active':''} onClick={()=>change({sheet:true})}><Grid2X2/>A4 sheet</button></div>
 return <main onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(!busy)upload(e.dataTransfer.files[0])}}>
 <input ref={file} type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={e=>{upload(e.target.files?.[0]);e.target.value=''}}/>
 <header><strong><Sticker/>Sticker Studio</strong>
 <input className="name" aria-label="Project name" value={doc.name} onChange={e=>put({...doc,name:e.target.value})} maxLength={80}/>
 <small>{doc===saved?'Saved locally':doc===initial?'Local project':'Unsaved'}</small>
 <button title="Open project" onClick={library}><FolderOpen/></button><button title="Save project (Ctrl S)" disabled={!doc.name.trim()} onClick={save}><Save/></button>
 <span className="divider"/><button title="Undo" disabled={!past.length} onClick={undo}><Undo2/></button><button title="Redo" disabled={!future.length} onClick={redo}><Redo2/></button>
 <button className="ml-auto" title="Print help" onClick={()=>open('Print help')}><CircleHelp/></button>
 <button className="primary" disabled={!i} onClick={()=>open('Export PNG')}><Download/>Export</button></header>
 <nav>{tools.map(([name,Icon])=><button key={name} className={panel===name?'active':''} onClick={()=>name==='Upload'?file.current?.click():choose(name)}><Icon/>{name}</button>)}</nav>
 <section><div className="toolbar">{mode}<div className="flex items-center"><button title="Zoom out" onClick={()=>Z(Math.max(.25,zoom-.25))}><Minus/></button><button title="Fit preview" onClick={()=>Z(1)}>{zoom*100}%</button><button title="Zoom in" onClick={()=>Z(Math.min(4,zoom+.25))}><Plus/></button></div></div>
 <div className="stage" ref={stage}>
 {!i&&!sheet?<div className="empty"><Flower/><h1>Make your first sticker</h1><p>Drop an image here or choose one from your device.</p><button className="primary" onClick={()=>file.current?.click()}><ImagePlus/>Upload image</button><small>PNG, JPG or WebP · Up to 10 MB</small>
 <button className="link" onClick={()=>change({sheet:true})}><Grid2X2/>Start an A4 sticker sheet</button></div>:
 <div className={sheet?'paper':'transparent'} style={sheet?{width:210*scale,height:297*scale}:{}}>
 {!i&&<button className="primary" onClick={()=>file.current?.click()}><Upload/>Upload image</button>}
 {(sheet?items:i?[i]:[]).map(a=><Surface key={a.id} doc={doc} i={a} selected={i===a} select={()=>pick(a.id)} scale={scale} update={v=>edit(v,a)} tool={tool} radius={radius} original={original&&a===i} fail={fail}/>)}</div>}
 </div>
 <footer><span><File/>{sheet?'A4 · 210 × 297 mm':'Single sticker'}</span><span>{i?i.w.toFixed(1)+' × '+i.h.toFixed(1)+' mm art':'No selection'}</span><span className="ml-auto">{i?q+' native PPI':'Target '+ppi+' PPI'}</span></footer></section>
 <aside><h2><SlidersHorizontal/>{panel==='Select'?'Properties':panel}</h2>
 {!i?<div className="placeholder"><SquareDashed/><h3>No sticker selected</h3><p>Upload an image to adjust its size, background and outline.</p></div>:<>
 <article><div className="row"><strong>Sticker {k+1}</strong><button title="Duplicate" onClick={duplicate}><Copy/></button><button title="Delete" onClick={remove}><Trash2/></button></div>
 <small>{i.asset.w} × {i.asset.h} px · {Math.ceil(i.asset.bytes/1024)} KB · {i.asset.alpha?'Alpha':'Opaque'}</small></article>
 {panel==='Select'&&<article><div className="row"><strong>Artwork size</strong><select aria-label="Units" value={unit} onChange={e=>units(+e.target.value)}><option value="1">mm</option><option value="10">cm</option><option value="25.4">in</option></select></div>
 <div className="pair">{(['w','h'] as const).map(a=><Field key={a} label={a==='w'?'Width':'Height'} value={i[a]/unit} min={1/unit} max={500/unit} on={v=>{const f=v*unit/i[a];edit({w:i.w*f,h:i.h*f})}}/>)}</div>
 {sheet&&<div className="pair"><Field label="Center X (mm)" value={i.x} max={210} on={x=>edit({x})}/><Field label="Center Y (mm)" value={i.y} max={297} on={y=>edit({y})}/></div>}
 <Field label="Rotation (°)" min={-360} max={360} value={i.angle} on={angle=>edit({angle})}/>
 <button className="wide" onClick={()=>choose('Mask')}><Blend/>Edit background</button><button className="wide" onClick={()=>choose('Outline')}><ScanLine/>Edit outline</button></article>}
 {panel==='Crop'&&<article><strong>Trim edges (%)</strong><div className="pair">{['Left','Top','Right','Bottom'].map((label,n)=><Field key={n} label={label} value={i.crop[n]*100} max={95} on={v=>{
 const crop:Item['crop']=[...i.crop];crop[n]=v/100
 edit({crop,w:i.w*(1-crop[0]-crop[2])/(1-i.crop[0]-i.crop[2]),h:i.h*(1-crop[1]-crop[3])/(1-i.crop[1]-i.crop[3])})
 }}/>)}</div><p>Trim the original image without stretching it. Undo to restore.</p></article>}
 {panel==='Mask'&&<article><button className="primary" onClick={()=>edit({remove:!i.remove})}>{i.remove?'Disable removal':'Remove flat background'}</button>
 <p>Samples the edges. Use a brush for complex photos.</p>
 <Field label="Color tolerance" value={i.tolerance} max={200} on={v=>edit({tolerance:Math.round(v)})}/>
 <div className="row">{(['Move','Erase','Restore'] as const).map(t=><button key={t} className={tool===t?'active':''} onClick={()=>{brush(t);compare(false)}}>{t}</button>)}</div>
 <Field label="Brush radius (% of short side)" value={radius} min={1} max={25} on={size}/>
 <button className="wide" onClick={()=>{brush('Move');compare(!original)}}>{original?'Show edited':'Show original'}</button><button onClick={()=>edit({strokes:[]})}>Clear brush strokes</button></article>}
 {panel==='Outline'&&<article><Field label="Artwork border (mm)" max={15} value={i.border} on={border=>edit({border})}/>
 <label>Color <input type="color" value={i.color} onChange={e=>edit({color:e.target.value})}/></label>
 <label><input type="checkbox" checked={i.smooth} onChange={()=>edit({smooth:!i.smooth})}/> Smooth rounded edges</label><p>This visible border adds to the artwork size. It is separate from a machine cutline.</p></article>}
 {panel==='Layers'&&<article><div className="row"><button disabled={k===items.length-1} onClick={()=>layer(k+1)}><ArrowUp/>Forward</button><button disabled={!k} onClick={()=>layer(k-1)}><ArrowDown/>Back</button></div>
 {items.map((a,n)=><button key={a.id} className={'wide '+(a===i?'active':'')} onClick={()=>pick(a.id)}>Sticker {n+1}</button>).reverse()}</article>}
 </>}
 <article><strong><Printer/>Print settings</strong><Field label="Target resolution (PPI)" value={ppi} min={72} max={600} on={v=>change({ppi:Math.round(v)})}/>
 {i&&<p className={q<ppi?'warning':''}>{q} native PPI · {q>=ppi?'Good':q<ppi/2?'Very low detail':'Below target'}</p>}
 <button className="link" onClick={()=>open('Print help')}>Home printing guide</button></article></aside>
 {modal&&<div className="shade"><div role="dialog"><div className="row"><h2>{modal}</h2><button title="Close" onClick={()=>open('')}><X/></button></div>
 {modal==='Print help'?<ol>{['Match paper size and sticker media in the driver.','Choose high or photo quality for that paper.','Print at 100% actual size. Disable Fit to page.','Check printer and paper color profiles. Use sRGB source artwork here.','Measure a plain-paper test before printing stickers.','Let ink dry as the paper maker recommends.'].map(t=><li key={t}>{t}</li>)}</ol>:modal==='Open project'?<>
 <p>{list.length?'Opening replaces unsaved changes.':'No saved projects yet.'}</p>
 {list.map(a=><button key={a.id} className="wide" onClick={()=>run('Loading',async()=>{const d=project.parse(await (await request('projects?id='+a.id)).json());put(d);mark(d);back([]);forward([]);choose('Select');open('')})}>{a.name}</button>)}
 <button className="link" onClick={()=>{put(initial);back([]);forward([]);choose('Select');open('')}}>New blank project</button></>:i&&<>
 <p>RGBA PNG · {ppi} PPI · Resampled to size. Use sRGB originals. Profiles are omitted.</p>
 {warning&&<p className="warning">Some artwork is below target. Enlarging pixels cannot recover missing detail.</p>}
 <p>Selected sticker includes the border and rotation. A4 clips anything outside the page.</p>
 <button className="primary" onClick={()=>download(false)}>Selected sticker</button>
 {sheet&&<button className="wide" onClick={()=>download(true)}>A4 sheet · {Math.round(210*ppi/25.4)} × {Math.round(297*ppi/25.4)} px</button>}</>}
 </div></div>}
 {busy&&<div className="shade" role="status"><strong>{busy}…</strong></div>}
 {msg&&<button role="alert" className="alert" onClick={()=>fail('')}>{msg}<X/></button>}
 </main>
}
