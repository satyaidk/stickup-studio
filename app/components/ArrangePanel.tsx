import { SheetBackground } from './SheetBackground';
import { Grid2X2, X } from 'lucide-react';
import {useState} from 'react';
import {selectionBounds} from '../packing';
import { Field } from './Field';
import { useEditor } from '../editor';

function PrecisionPanel(){
  const {doc,paper,items,selectedIds,moveSelection,snapping,setSnapping,rulers,setRulers,
    showGuides,setShowGuides,change,addGuide}=useEditor();
  const [axis,setAxis]=useState<'x'|'y'>('x');
  const guides=doc.guides??[];
  const selected=items.filter(i=>selectedIds.includes(i.id));
  const box=selected.length?selectionBounds(selected):undefined;
  return <article>
    {box && <>
      <strong>Position · {selected.length>1?'selection':'sticker'} center</strong>
      <form className="guide-form" key={selectedIds.join()+':'+box.x+':'+box.y} onSubmit={e=>{
        e.preventDefault();
        const data=new FormData(e.currentTarget);
        const delta=(key:'x'|'y')=>Number(data.get(key))===+box[key].toFixed(3)?0:Number(data.get(key))-box[key];
        moveSelection(delta('x'),delta('y'));
      }}>
        <label>X (mm)<input name="x" type="number" min={0} max={paper.width} step="any" required defaultValue={+box.x.toFixed(3)}/></label>
        <label>Y (mm)<input name="y" type="number" min={0} max={paper.height} step="any" required defaultValue={+box.y.toFixed(3)}/></label>
        <button className="wide">Apply position</button>
      </form>
      <small>Measured from the top left of the page.</small>
    </>}
    <strong>Rulers and guides</strong>
    <label><input type="checkbox" checked={snapping} onChange={e=>setSnapping(e.target.checked)}/> Snap while dragging</label>
    <label><input type="checkbox" checked={rulers} onChange={e=>setRulers(e.target.checked)}/> Show mm rulers</label>
    <label><input type="checkbox" checked={showGuides} onChange={e=>setShowGuides(e.target.checked)}/> Show custom guides</label>
    <small>{rulers?'Click a ruler to add a guide. ':''}Hold Alt to bypass snapping. Guides never print.</small>
    <form className="guide-form" onSubmit={e=>{
      e.preventDefault();
      addGuide(axis,Number(new FormData(e.currentTarget).get('at')));
    }}>
      <label>Direction<select value={axis} onChange={e=>setAxis(e.target.value==='x'?'x':'y')}>
        <option value="x">Vertical</option><option value="y">Horizontal</option>
      </select></label>
      <label>{axis==='x'?'From left':'From top'} (mm)<input type="number" key={axis} name="at" min={0} max={axis==='x'?paper.width:paper.height} step=".01" required defaultValue={(axis==='x'?paper.width:paper.height)/2}/></label>
      <button className="wide">Add guide</button>
    </form>
    {!!guides.length && <div className="guide-tags">{guides.map((g,n)=>
      <button key={n} aria-label={'Remove '+g.axis.toUpperCase()+' guide at '+g.at+' mm'}
        onClick={()=>change({guides:guides.filter((_,i)=>i!==n)})}>{g.axis.toUpperCase()} {g.at} mm<X/></button>)}</div>}
  </article>
}

export function ArrangePanel() {
  const {
    items,sheet,
    gap,
    layout,
    allSize,
    setBatchSize,
    choose
  } = useEditor();
  return <>
    {sheet && <PrecisionPanel/>}
    {!!items.length && <article>
      <strong>Sheet layout · {items.length} {items.length===1?'sticker':'stickers'}</strong>
      <Field label="Minimum spacing (mm)" max={20} value={gap} on={v => layout(items, v)} />
      <button className="primary" onClick={() => layout(items)}>
        <Grid2X2 />Auto-arrange</button>
      <small>Keeps current sizes and the current page margins. Drag stickers to move them. Crowded placements snap to free space.</small>
      {items.some(i=>i.locked||i.hidden||i.groupId) && <small>Groups, locked and hidden stickers stay in place and keep their sizes.</small>}
      <Field label="This page · longest side (mm)" min={1} max={200} value={allSize} on={setBatchSize} />
      <button className="wide" onClick={() => layout(items.map(a => {
        if (a.hidden || a.locked || a.groupId) return a;
        const f = allSize / Math.max(a.w, a.h);
        return {
          ...a,
          w: Math.max(1, a.w * f),
          h: Math.max(1, a.h * f)
        };
      }), gap, 'Resizing stickers')}>Resize all and arrange</button>
      <button className="wide" onClick={() => choose('Select')}>Edit selected sticker</button>
    </article>}
    <SheetBackground />
  </>;
}
