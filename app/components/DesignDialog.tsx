import {useEffect,useState} from 'react'
import {AlignCenter,AlignLeft,AlignRight,Bold,Italic,X,Type,RectangleHorizontal,Circle,Square,Star,Badge,Heart} from 'lucide-react'
import {type Design,type Item} from '../model'
import {useEditor} from '../editor'
import {request} from '../apiClient'

const shapes=[
  ['Text only',Type],['Label',RectangleHorizontal],['Circle',Circle],['Square',Square],
  ['Star',Star],['Seal',Badge],['Heart',Heart]
] as const
const initial:Design={text:'Made with love',font:'Sans',align:'center',bold:true,italic:false,
  shape:'Label',ink:'#ffffff',fill:'#623ed9',scale:90,spacing:20}

export function DesignDialog({item}:{item?:Item}) {
  const {open,applyDesign,modal}=useEditor()
  const [spec,set]=useState(item?.design??initial)
  const [preview,show]=useState<{spec:Design,url:string,blob:Blob}>()
  const [failed,fail]=useState<Design>()
  const text=!!spec.text.trim()
  const plain=spec.shape==='Text only'
  const problem=!text&&plain?'Enter text or choose a shape.':
    spec.text.split('\n').length>5?'Use up to five lines.':
    text&&!plain&&spec.ink===spec.fill?'Choose different text and shape colors.':''
  const ready=preview?.spec===spec&&!problem
  const reset=item && (item.crop.some(Boolean)||item.strokes.length||item.remove||item.samples?.length||item.lasso||item.region||item.trim||item.feather)
  function update(patch:Partial<Design>){set({...spec,...patch})}
  useEffect(()=>{
    if(problem)return
    let active=true
    const timer=setTimeout(async()=>{
      try{
        const blob=await (await request('design',spec)).blob()
        if(active)show({spec,url:URL.createObjectURL(blob),blob})
      }catch{if(active)fail(spec)}
    },250)
    return ()=>{active=false;clearTimeout(timer)}
  },[spec,problem])
  useEffect(()=>()=>{if(preview)URL.revokeObjectURL(preview.url)},[preview])
  return <div className="shade">
    <div role="dialog" aria-label={modal} aria-modal="true" className="design-dialog">
      <div className="row"><h2>{modal}</h2><button title="Close" onClick={()=>open('')}><X/></button></div>
      <form onSubmit={e=>{
        e.preventDefault()
        if(ready&&preview)applyDesign(spec,preview.blob,Number(new FormData(e.currentTarget).get('length')))
      }}>
        <div className="design-proof" aria-busy={!ready&&!problem&&failed!==spec}>
          {preview&&<img alt="Sticker design preview" style={{opacity:ready?1:.35}} src={preview.url}/>}
          {!ready&&<span role="status">{problem||(failed===spec?'Preview unavailable. Check local fonts and Python.':'Updating preview…')}</span>}
        </div>
        <div className="design-fields">
          <strong>Shape</strong>
          <div className="design-shapes">{shapes.map(([shape,Icon])=>
            <button key={shape} type="button" title={shape} aria-label={shape} aria-pressed={shape===spec.shape}
              onClick={()=>update({shape})}><Icon/></button>)}</div>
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
          </>}
          <div className="pair">
            {text&&<label>Text color<input type="color" value={spec.ink} onChange={e=>update({ink:e.target.value})}/></label>}
            {!plain&&<label>Shape color<input type="color" value={spec.fill} onChange={e=>update({fill:e.target.value})}/></label>}
          </div>
          <label>Longest side (mm)<input type="number" required name="length" min="1" max="500" step="any"
            defaultValue={item?Math.max(item.w,item.h):60}/></label>
          {!!reset&&<small>Updating the source resets the crop and mask. Undo restores them.</small>}
          <button className="primary" disabled={!ready}>{item?'Update sticker':'Add sticker'}</button>
        </div>
      </form>
    </div>
  </div>
}
