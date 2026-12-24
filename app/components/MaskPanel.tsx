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
    setRadius
  } = useEditor();
  if (!selectedItem) return null;
  return <article>
    <button className="primary" onClick={() => edit({
      remove: !selectedItem.remove,
      region: undefined
    })}>{selectedItem.region ? 'Use flat background removal' : selectedItem.remove ? 'Disable removal' : 'Remove flat background'}</button>
    <p>Samples the edges. Use a brush for complex photos.</p>
    <Field label="Color tolerance" value={selectedItem.tolerance} max={200} on={v => edit({
      tolerance: Math.round(v)
    })} />
    <div className="row">{(['Move', 'Erase', 'Restore'] as const).map(t =>
      <button aria-pressed={tool===t} key={t} className={tool === t ? 'active' : ''} onClick={() => {
        setBrush(t);
        setOriginal(false);
      }}>{t}</button>)}</div>
    <Field label="Brush radius (% of short side)" value={radius} min={1} max={25} on={setRadius} />
    <button className="wide" onClick={() => {
      setBrush('Move');
      setOriginal(!original);
    }}>{original ? 'Show edited' : 'Show original'}</button>
    <button onClick={() => edit({
      strokes: []
    })}>Clear brush strokes</button>
  </article>;
}
