import {useState} from 'react'
import {Download, Scissors} from 'lucide-react'
import {useEditor} from '../editor'
import {fits} from '../packing'
import {updateTargets, type Scope} from '../scope'
import type {Item} from '../model'
import {ScopePicker} from './ScopePicker'
import {Field} from './Field'
import {RingControls} from './RingControls'

export function OutlinePanel() {
  const {selectedItem,selectedIds,items,gap,sheet,cut,trace,applyBatch,layout,setError,edit,borderWidth,borderHeight,paper} = useEditor()
  const [scope,setScope] = useState<Scope>(selectedIds.length>1?'selection':'one')
  const [reflow,allow] = useState(false)
  if (!selectedItem) return null
  const item = selectedItem
  const outline = item.outline ?? {width:0,color:'#161621'}

  function apply(patch:Partial<Item>){
    if(scope==='one') return edit(patch)
    const next=updateTargets(items,item,selectedIds,scope,patch)
    if(!sheet || next.every(a=>fits(a,next,gap,paper))) return applyBatch({items:next},'Finishing sticker edges')
    if(reflow) return layout(next,gap,'Arranging and finishing stickers')
    setError('More space needed. Enable auto-arrange in Outline or reduce the thickness.')
  }

  return <>
    <article>
      <ScopePicker value={scope} onChange={setScope}/>
      <small>Changes apply immediately. Shift-click stickers to select several, or use Layers.</small>
      {sheet && scope!=='one' && <label><input type="checkbox" checked={reflow} onChange={e=>allow(e.target.checked)}/> Auto-arrange sheet if needed</label>}
      {scope!=='one' && <button className="primary" onClick={()=>apply({border:item.border,color:item.color,smooth:item.smooth,outline,cut})}>
        Copy current style to {scope==='all'?'all':'selection'}
      </button>}
    </article>
    <article>
      <RingControls name="Border" color={item.color} width={item.border} max={15}
        onWidth={border=>apply({border})} onColor={color=>apply({color,border:item.border||2})}/>
      <label><input type="checkbox" checked={item.smooth} onChange={()=>apply({smooth:!item.smooth})}/> Smooth borders and cut paths</label>
    </article>
    <article>
      <RingControls name="Outer outline" color={outline.color} width={outline.width} max={10}
        onWidth={width=>apply({outline:{...outline,width}})}
        onColor={color=>apply({outline:{color,width:outline.width||0.5}})}/>
      <small>Printed size with both edges · {borderWidth.toFixed(1)} × {borderHeight.toFixed(1)} mm</small>
    </article>
    <article>
      <strong><Scissors/>Die-cut guide</strong>
      <label><input type="checkbox" checked={cut.visible} onChange={()=>apply({cut:{...cut,visible:!cut.visible}})}/> Show exterior path</label>
      <label>Line color <input aria-label="Cut line color" type="color" value={cut.color} onChange={e=>apply({cut:{...cut,visible:true,color:e.target.value}})}/></label>
      <Field label="Cut offset (mm)" min={0} max={10} value={cut.offset??0} on={offset=>apply({cut:{...cut,offset,visible:true}})}/>
      <label><input type="checkbox" checked={!!cut.unified}
        onChange={()=>apply({cut:{...cut,unified:!cut.unified,visible:true}})}/> One path around all artwork</label>
      <small>A unified path uses the convex outline of the whole sticker. The guide does not change the printed artwork.</small>
      <button className="wide" onClick={()=>trace()}><Download/>Current cutline SVG</button>
    </article>
  </>
}
