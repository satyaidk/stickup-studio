import { Download, Scissors } from 'lucide-react';
import { Field } from './Field';
import { useEditor } from '../editor';
import { fits } from '../packing';

export function OutlinePanel() {
  const {
    selectedItem,
    edit,
    borderWidth,
    borderHeight,
    cut,
    trace,
    sheet,
    items,
    gap,
    change,
    setError
  } = useEditor();
  if (!selectedItem) return null;
  return <>
    <article>
      <strong>Printed border</strong>
      <div className="row">
        <label>Color <input aria-label="Border color" type="color" value={selectedItem.color} onChange={e => edit({
          color: e.target.value,
          border: selectedItem.border || 2
        })} />
        </label>
        <code>{selectedItem.color}</code>
      </div>
      <div className="swatches">{['#ffffff', '#161621', '#ff4382', '#ffb638', '#6b4aff', '#16b697'].map(color =>
        <button title={color} key={color} onClick={() => edit({
          color,
          border: selectedItem.border || 2
        })} style={{
          background: color
        }} className={color === selectedItem.color ? 'chosen' : ''} />)}</div>
      <Field label="Thickness (mm)" max={15} value={selectedItem.border} on={border => edit({
        border
      })} />
      <div className="row">{[0, 1, 2, 3, 5].map(border =>
        <button key={border} className={selectedItem.border === border ? 'active' : ''} onClick={() => edit({
          border
        })}>{border || 'Off'}</button>)}</div>
      <label>
        <input type="checkbox" checked={selectedItem.smooth} onChange={() => edit({
          smooth: !selectedItem.smooth
        })} /> Smooth edges</label>
      <small>With border · {borderWidth.toFixed(1)} × {borderHeight.toFixed(1)} mm</small>
    </article>
    <article>
      <strong>
        <Scissors />Die-cut preview</strong>
      <label>
        <input type="checkbox" checked={cut.visible} onChange={() => edit({
          cut: {
            ...cut,
            visible: !cut.visible
          }
        })} /> Show exterior cut path</label>
      <div className="row">
        <label>Line color <input aria-label="Cut line color" type="color" value={cut.color} onChange={e => edit({
          cut: {
            visible: true,
            color: e.target.value
          }
        })} />
        </label>
        <code>{cut.color}</code>
      </div>
      <small>Follows the outside of the border. The guide stays out of printed PNGs. Opaque images trace as rectangles.</small>
      <button className="wide" onClick={() => trace()}>
        <Download />Cutline SVG</button>
      {sheet && items.length > 1 && <button className="wide" onClick={() => {
        const next = items.map(a => ({
          ...a,
          border: selectedItem.border,
          color: selectedItem.color,
          smooth: selectedItem.smooth,
          cut
        }));
        if (next.every(a => fits(a, next, gap))) change({
          items: next
        }); else setError('Arrange with more spacing before applying this border to all stickers.');
      }}>Apply border and guide to all</button>}
      <small>Check scale and path settings in your cutter software. No registration marks.</small>
    </article>
  </>;
}
