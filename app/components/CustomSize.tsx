import {useState} from 'react'
import {Link2,Unlink2,X,Scaling} from 'lucide-react'
import {useEditor} from '../editor'
import {quality,type Item} from '../model'
import {place} from '../packing'
import {edgeAllowance,resizeDimension,validDimensions,type Dimensions} from '../sizing'

const rounded=(value:number)=>Number(value.toFixed(4))

export function CustomSize({item}:{item:Item}){
  const {unit,setUnits,edit,open,items,sheet,gap,ppi,paper}=useEditor()
  const [linked,lock]=useState(true)
  const [include,includeEdges]=useState(true)
  const [size,setSize]=useState<Dimensions>({w:item.w,h:item.h})
  const [typing,type]=useState<{axis:keyof Dimensions,text:string}>()
  const edges=edgeAllowance(item)
  const allowance=include?edges:0
  const valid=validDimensions(size)&&typing?.text!==''
  const candidate={...item,...size}
  const fitted=valid&&sheet?place(candidate,items,gap,true,paper):candidate
  const shifted=fitted&&(fitted.x!==item.x||fitted.y!==item.y)
  const native=valid?quality(candidate):0

  function update(axis:keyof Dimensions,text:string){
    type({axis,text})
    if(text!=='')setSize(resizeDimension(item,size,axis,Number(text),unit,allowance,linked))
  }
  return <div className="shade">
    <form role="dialog" aria-label="Custom sticker size" className="size-dialog" onSubmit={event=>{
      event.preventDefault()
      if(!valid||!fitted)return
      edit(fitted)
      open('')
    }}>
      <div className="row"><h2><Scaling/>Custom size</h2>
        <button type="button" title="Close" onClick={()=>open('')}><X/></button>
      </div>
      <div className="row">
        <select aria-label="Size includes" value={include?'finished':'art'} onChange={e=>{type(undefined);includeEdges(e.target.value==='finished')}}>
          <option value="finished">Sticker with borders</option>
          <option value="art">Artwork only</option>
        </select>
        <select aria-label="Size units" value={unit} onChange={e=>{type(undefined);setUnits(Number(e.target.value))}}>
          <option value={1}>mm</option><option value={10}>cm</option><option value={25.4}>in</option>
        </select>
      </div>
      <div className="size-fields">
        {(['w','h'] as const).map(axis=><label key={axis}>{axis==='w'?'Width':'Height'}
          <input data-initial-focus={axis==='w'} type="number" required step="any"
            onFocus={e=>e.target.select()} onChange={e=>update(axis,e.target.value)}
            value={typing?.axis===axis?typing.text:rounded((size[axis]+allowance)/unit)}/>
        </label>)}
        <button type="button" aria-pressed={linked} title={linked?'Unlock proportions':'Link proportions'}
          onClick={()=>{
            if(!linked&&valid){
              const axis=typing?.axis??'w'
              setSize(resizeDimension(item,size,axis,size[axis],1,0,true))
            }
            lock(!linked)
          }}>{linked?<Link2/>:<Unlink2/>}</button>
      </div>
      <small>{linked?'Artwork proportions linked':'Width and height are independent'} · Borders stay at their current thickness.</small>
      {!valid?<p className="warning">Allow 1–500 mm for each artwork dimension, plus {rounded(edges)} mm for borders when included.</p>:
        !fitted?<p className="warning">No space at this size. Reduce the dimensions or adjust the sheet spacing.</p>:
        <div className="size-result">
          <strong>{rounded(size.w+edges)} × {rounded(size.h+edges)} mm finished</strong>
          <small className={native<ppi?'warning':''}>{native} native PPI · Before rotation</small>
          {shifted&&<small>Moves to the nearest available space to avoid overlap.</small>}
        </div>}
      <div className="row">
        <button type="button" onClick={()=>{setSize({w:item.w,h:item.h});type(undefined)}}>Reset</button>
        <button disabled={!valid||!fitted} className="primary" type="submit">Apply size</button>
      </div>
    </form>
  </div>
}
