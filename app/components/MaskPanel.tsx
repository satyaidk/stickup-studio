import { Field } from './Field';
import { useEditor } from '../editor';

export function MaskPanel() {
  const {
    selectedItem,
    edit,
    tool,
    setBrush,
    setOriginal,
    original,
    radius,
    softness,setSoftness,
    setRadius
  } = useEditor();
  if (!selectedItem) return null;
  const samples = selectedItem.samples??[];
  function change(settings:Parameters<typeof edit>[0]) {
    setOriginal(false);
    edit(settings);
  }
  return <article className="mask-panel">
    <strong>Background</strong>
    <button className="wide" onClick={() => change({
      remove: !selectedItem.remove, scan:undefined,
      region: undefined, joined: undefined, localMask:true
    })}>{selectedItem.region ? 'Use flat background removal' : selectedItem.remove ? 'Disable removal' : 'Remove flat background'}</button>
    <button aria-pressed={tool==='Sample'} className={tool==='Sample'?'wide active':'wide'} onClick={()=>{
      setOriginal(false);
      setBrush(tool==='Sample'?'Move':'Sample');
    }}>{tool==='Sample'?'Stop picking colors':'Pick a color to remove'}</button>
    <p>{tool==='Sample'?'Click a background area on the sticker. Only connected colors are removed.':'Automatic removal samples the crop edges. Pick a color for isolated areas.'}</p>
    {!!samples.length && <button className="wide" onClick={()=>change({samples:samples.slice(0,-1)})}>
      Undo last sample ({samples.length}/12)</button>}
    <Field label="Color tolerance" value={selectedItem.tolerance} max={200} on={v => change({
      tolerance: Math.round(v)
    })} />
    <strong>Refine edges</strong>
    <div className="pair">
      <Field label="Trim (px)" value={selectedItem.trim??0} max={12} on={v=>change({trim:Math.round(v)})}/>
      <Field label="Feather (px)" value={selectedItem.feather??0} max={8} on={v=>change({feather:v})}/>
    </div>
    <p>Trim removes a thin fringe. Feather softens the edge. Both use source pixels.</p>
    <strong>Brush</strong>
    <div className="row">{(['Move', 'Erase', 'Restore'] as const).map(t =>
      <button aria-pressed={tool===t} key={t} className={tool === t ? 'active' : ''} onClick={() => {
        setBrush(t);
        setOriginal(false);
      }}>{t}</button>)}</div>
    <label>Radius · {radius}% of short side
      <input type="range" min={.25} max={25} step={.25} value={radius} onChange={e=>setRadius(+e.target.value)}/>
    </label>
    <label>Softness · {softness}%
      <input type="range" min={0} max={100} value={softness} onChange={e=>setSoftness(+e.target.value)}/>
    </label>
    <button className="wide" onClick={() => {
      setBrush('Move');
      setOriginal(!original);
    }}>{original ? 'Show edited' : 'Show original'}</button>
    <button disabled={!selectedItem.strokes.length} onClick={() => change({
      strokes: []
    })}>Clear brush strokes</button>
  </article>;
}
