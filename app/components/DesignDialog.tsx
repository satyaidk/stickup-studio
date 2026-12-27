import {useEffect,useState,useRef} from 'react'
import {ArrowUp,ArrowDown,Copy,Trash2,Eye,EyeOff,Plus,ImagePlus} from 'lucide-react'
import {pagesOf} from '../pages'
import {AlignCenter,AlignLeft,AlignRight,Bold,Italic,X,Type,RectangleHorizontal,Circle,Square,Star,Badge,Heart,SquareDashed} from 'lucide-react'
import {asset,type Design,type DesignElement,type Item} from '../model'
import {useEditor} from '../editor'
import {request} from '../apiClient'

const shapes=[
  ['Text only',Type],['Label',RectangleHorizontal],['Circle',Circle],['Square',Square],
  ['Star',Star],['Seal',Badge],['Heart',Heart]
] as const
const initial:Design={text:'Made with love',font:'Sans',align:'center',bold:true,italic:false,
  shape:'Label',ink:'#ffffff',fill:'#623ed9',scale:90,spacing:20}

export function DesignDialog({item}:{item?:Item}) {
  const {open,applyDesign,modal,doc}=useEditor()
  const [design,set]=useState(item?.design??initial)
  const [index,select]=useState(-1)
  const [importing,setImporting]=useState(false)
  const [importError,setImportError]=useState('')
  const photoInput=useRef<HTMLInputElement>(null)
  const elements=design.elements??[]
  const element=elements[index]
  const spec=element??design
  const drag=useRef<{x:number,y:number,left:number,top:number}|null>(null)
  const [palette,setPalette]=useState('Studio')
  const palettes:Record<string,string[]>={
    Studio:['#201736','#623ed9','#fb6577','#ffae33','#ffdf71','#58d9bc','#2878cc','#ffffff'],
    Garden:['#15382e','#648e48','#bacd88','#fff7d9','#ea8c64','#b94038','#683c4c','#ffffff'],
    Coast:['#102653','#3460c9','#408cae','#61bcb4','#afeade','#fce5c9','#e58d71','#ffffff']
  }
  const projectColors=pagesOf(doc).flatMap(page=>page.items.flatMap(i=>
    i.design?[i.design,...(i.design.elements??[])].flatMap(s=>[s.fill,s.ink,...(s.strokeColor?[s.strokeColor]:[])]):[]))
  if(projectColors.length)palettes.Project=[...new Set(projectColors)]
  const [target,paint]=useState<'ink'|'fill'|'strokeColor'>('fill')
  const [preview,show]=useState<{spec:Design,url:string,blob:Blob}>()
  const [failed,fail]=useState<{spec:Design,message:string}>()
  const transparent=!element&&design.shape==='Transparent'
  const photo=!!element?.photo
  const text=!photo&&!transparent&&!!spec.text.trim()
  const plain=spec.shape==='Text only'
  const colorKey=target==='strokeColor'&&text&&spec.stroke?'strokeColor':
    plain?'ink':!text||target!=='ink'?'fill':'ink'
  const invalid=[design,...elements].findIndex(s=>!('photo' in s && s.photo)&&s.shape!=='Transparent'&&(s.text.split('\n').length>5||
    (s.shape==='Text only'?!s.text.trim():s.text.trim()&&s.ink===s.fill&&!s.stroke)))
  const problem=design.shape==='Transparent'&&!elements.some(layer=>!layer.hidden) ? 'Add a visible image, shape or text layer.' : invalid<0?'':(invalid?'Layer '+invalid:'Base')+' needs visible text or a shape, with up to five lines and contrasting colors.'
  const ready=preview?.spec===design&&!problem&&!importing
  const reset=item && (item.crop.some(Boolean)||item.strokes.length||item.remove||item.samples?.length||item.lasso||item.region||item.trim||item.feather)
  function update(patch:Partial<DesignElement>){
    set(current=>index<0?{...current,...patch}:{...current,elements:current.elements?.map((s,n)=>n===index?{...s,...patch}:s)})
  }
  function add(layer:DesignElement){
    set(current=>({...current,elements:[...(current.elements??[]),{...layer,id:crypto.randomUUID()}]}))
    select(elements.length)
    paint(layer.shape==='Text only'?'ink':'fill')
  }
  async function importPhoto(file:File) {
    setImporting(true)
    setImportError('')
    try {
      const source=asset.parse(await (await request('assets',file)).json())
      add({...initial,photo:source,x:50,y:50,size:75,rotation:0,opacity:100})
    } catch(error) {
      setImportError(error instanceof Error?error.message:'Could not import the image.')
    } finally {
      setImporting(false)
    }
  }
  function move(offset:number){
    const next=[...elements]
    next.splice(index,1)
    next.splice(index+offset,0,element)
    set({...design,elements:next})
    select(index+offset)
  }
  useEffect(()=>{
    if(problem)return
    let active=true
    const timer=setTimeout(async()=>{
      try{
        const response=await request('design',design)
        const blob=await response.blob()
        if(active)show({spec:design,url:URL.createObjectURL(blob),blob})
      }catch(error){if(active)fail({spec:design,message:error instanceof Error?error.message:'Design preview failed.'})}
    },250)
    return ()=>{active=false;clearTimeout(timer)}
  },[design,problem])
  useEffect(()=>()=>{if(preview)URL.revokeObjectURL(preview.url)},[preview])
  return <div className="shade">
    <div role="dialog" aria-label={modal} aria-modal="true" className="design-dialog">
      <div className="row"><h2>{modal}</h2><button title="Close" onClick={()=>open('')}><X/></button></div>
      <form inert={importing} onSubmit={e=>{
        e.preventDefault()
        if(ready&&preview)applyDesign(design,preview.blob,Number(new FormData(e.currentTarget).get('length')))
      }}>
        <div className="design-proof" aria-busy={!ready&&!problem&&failed?.spec!==design}>
          {preview&&<img alt="Sticker design preview" draggable={false} src={preview.url}
            style={{cursor:element&&!element.hidden?'move':'default',touchAction:element?'none':'auto'}}
            onPointerDown={e=>{
              if(!element||element.hidden||!e.isPrimary)return
              drag.current={x:e.clientX,y:e.clientY,left:element.x,top:element.y}
              e.currentTarget.setPointerCapture(e.pointerId)
            }}
            onPointerMove={e=>{
              const d=drag.current
              if(!d||!e.isPrimary)return
              const rect=e.currentTarget.getBoundingClientRect()
              const clamp=(v:number)=>Math.max(0,Math.min(100,Math.round(v)))
              update({x:clamp(d.left+100*(e.clientX-d.x)/rect.width),y:clamp(d.top+100*(e.clientY-d.y)/rect.height)})
            }}
            onLostPointerCapture={()=>{drag.current=null}}/>}
          {!ready&&<span role="status">{problem||(failed?.spec===design?failed.message:'Updating preview…')}</span>}
        </div>
        <div className="design-fields">
          <div className="pair">
            <button type="button" disabled={elements.length>=12} onClick={()=>add({...initial,text:'Your text',shape:'Text only',
              ink:design.fill==='#ffffff'?'#201736':'#ffffff',x:50,y:78,size:40,rotation:0,opacity:100})}><Plus/>Add text</button>
            <button type="button" disabled={elements.length>=12} onClick={()=>add({...initial,text:'',shape:'Star',
              fill:'#ffdf71',x:80,y:12,size:25,rotation:0,opacity:100})}><Plus/>Add shape</button>
          </div>
          <input ref={photoInput} type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={e=>{
            const file=e.currentTarget.files?.[0]
            e.currentTarget.value=''
            if(file)void importPhoto(file)
          }}/>
          <button type="button" disabled={importing||elements.length>=12} onClick={()=>photoInput.current?.click()}>
            <ImagePlus/>{importing?'Importing image…':'Add image'}
          </button>
          {importError&&<small role="alert">{importError}</small>}
          {!!elements.length&&<label>Design layer<select value={index} onChange={e=>select(+e.target.value)}>
            <option value={-1}>Base · {design.shape}</option>
            {elements.map((s,n)=><option key={s.id??n} value={n}>{n+1} · {s.photo?'Image':s.text.trim().slice(0,24)||s.shape}{s.hidden?' (hidden)':''}</option>)}
          </select></label>}
          {element&&<>
            <div className="element-actions">
              <button type="button" title="Bring layer forward" disabled={index===elements.length-1} onClick={()=>move(1)}><ArrowUp/></button>
              <button type="button" title="Send layer backward" disabled={!index} onClick={()=>move(-1)}><ArrowDown/></button>
              <button type="button" title={element.hidden?'Show layer':'Hide layer'} onClick={()=>update({hidden:!element.hidden})}>{element.hidden?<EyeOff/>:<Eye/>}</button>
              <button type="button" title="Duplicate layer" disabled={elements.length>=12} onClick={()=>add({...element,x:element.x>90?element.x-8:element.x+8,hidden:false})}><Copy/></button>
              <button type="button" title="Delete layer" onClick={()=>{set({...design,elements:elements.filter((_,n)=>n!==index)});select(index-1)}}><Trash2/></button>
            </div>
            <small>{element.hidden?'Hidden in preview and export.':'Drag the preview to adjust this layer or use the sliders.'}</small>
            <div className="element-placement">
              {([['x','Horizontal',0,100],['y','Vertical',0,100],['size','Layer size',5,100],['rotation','Rotation',-180,180],['opacity','Opacity',1,100]] as const).map(([key,label,min,max])=>
                <label key={key}>{label} · {element[key]}{key==='rotation'?'°':'%'}<input type="range" min={min} max={max} value={element[key]} onChange={e=>update({[key]:+e.target.value})}/></label>)}
            </div>
          </>}
          {!photo&&<>
          <strong>Shape</strong>
          <div className="design-shapes">{shapes.map(([shape,Icon])=>
            <button key={shape} type="button" title={shape} aria-label={shape} aria-pressed={shape===spec.shape}
              onClick={()=>update({shape})}><Icon/></button>)}
            {!element&&<button type="button" title="Transparent" aria-label="Transparent" aria-pressed={transparent}
              onClick={()=>update({shape:'Transparent'})}><SquareDashed/></button>}
          </div>
          {!transparent&&<>
          <label>Text<textarea data-initial-focus maxLength={160} rows={3} value={spec.text}
            placeholder="Leave empty for a plain shape" onChange={e=>update({text:e.target.value})}/></label>
          <small>Up to five lines. Clear the text for a plain shape.</small>
          {text&&<>
            <div className="design-type">
              <select aria-label="Font family" value={spec.font} onChange={e=>update({font:e.target.value as Design['font']})}>
                {['Sans','Serif','Mono'].map(font=><option key={font}>{font}</option>)}
              </select>
              <button type="button" aria-label="Bold" aria-pressed={spec.bold} onClick={()=>update({bold:!spec.bold})}><Bold/></button>
              <button type="button" aria-label="Italic" aria-pressed={spec.italic} onClick={()=>update({italic:!spec.italic})}><Italic/></button>
              {([['left',AlignLeft],['center',AlignCenter],['right',AlignRight]] as const).map(([align,Icon])=>
                <button type="button" key={align} aria-label={'Align '+align} aria-pressed={spec.align===align}
                  onClick={()=>update({align})}><Icon/></button>)}
            </div>
            {!plain&&<label>Text size · {spec.scale}% of fit<input type="range" min={30} max={100} value={spec.scale} onChange={e=>update({scale:+e.target.value})}/></label>}
            {spec.text.includes('\n')&&<label>Line spacing · {spec.spacing}%<input type="range" min={0} max={100} value={spec.spacing} onChange={e=>update({spacing:+e.target.value})}/></label>}
            <details>
              <summary>Lettering effects</summary>
              <label className="caps-toggle"><input type="checkbox" checked={!!spec.uppercase} onChange={e=>update({uppercase:e.target.checked})}/> All caps</label>
              <label>Text outline · {spec.stroke??0}%<input type="range" min={0} max={10} value={spec.stroke??0}
                onChange={e=>update({stroke:+e.target.value})}/></label>
              {!!spec.stroke&&<label>Outline color<input type="color" value={spec.strokeColor??'#201736'} onChange={e=>update({strokeColor:e.target.value})}/></label>}
            </details>
          </>}
          <div className="pair">
            {text&&<label>Text color<input type="color" value={spec.ink} onChange={e=>update({ink:e.target.value})}/></label>}
            {!plain&&<label>Shape color<input type="color" value={spec.fill} onChange={e=>update({fill:e.target.value})}/></label>}
          </div>
          <div className="pair">
            <label>Palette<select value={palette} onChange={e=>setPalette(e.target.value)}>
              {Object.keys(palettes).map(p=><option key={p}>{p}</option>)}
            </select></label>
            <label>Apply color to<select value={colorKey} onChange={e=>paint(e.target.value as typeof target)}>
              {text&&<option value="ink">Text</option>}
              {!plain&&<option value="fill">Shape</option>}
              {text&&!!spec.stroke&&<option value="strokeColor">Outline</option>}
            </select></label>
          </div>
          <div className="design-colors">{palettes[palette].map(color=>
            <button type="button" key={color} title={'Use '+color} aria-pressed={spec[colorKey]===color}
              style={{background:color}} onClick={()=>update({[colorKey]:color})}/>)}</div>
          </>}
          </>}
          <label>Longest side (mm)<input type="number" required name="length" min="1" max="500" step="any"
            defaultValue={item?Math.max(item.w,item.h):60}/></label>
          {!!reset&&<small>Updating the source resets the crop and mask. Undo restores them.</small>}
          <button className="primary" disabled={!ready}>{item?'Update sticker':'Add sticker'}</button>
        </div>
      </form>
    </div>
  </div>
}
