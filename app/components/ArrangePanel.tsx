import { SheetBackground } from './SheetBackground';
import { Grid2X2 } from 'lucide-react';
import { Field } from './Field';
import { useEditor } from '../editor';

export function ArrangePanel() {
  const {
    items,
    gap,
    layout,
    allSize,
    setBatchSize,
    choose
  } = useEditor();
  return <>
    <article>
      <strong>A4 layout · {items.length} {items.length===1?'sticker':'stickers'}</strong>
      <Field label="Minimum spacing (mm)" max={20} value={gap} on={v => layout(items, v)} />
      <button className="primary" onClick={() => layout(items)}>
        <Grid2X2 />Auto-arrange</button>
      <small>Keeps current sizes and 5 mm page margins. Drag stickers to move them. Crowded placements snap to free space.</small>
      <Field label="This page · longest side (mm)" min={1} max={200} value={allSize} on={setBatchSize} />
      <button className="wide" onClick={() => layout(items.map(a => {
        const f = allSize / Math.max(a.w, a.h);
        return {
          ...a,
          w: Math.max(1, a.w * f),
          h: Math.max(1, a.h * f)
        };
      }), gap, 'Resizing stickers')}>Resize all and arrange</button>
      <button className="wide" onClick={() => choose('Select')}>Edit selected sticker</button>
    </article>
    <SheetBackground />
  </>;
}
