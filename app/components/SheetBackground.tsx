import { Check, Grid2X2 } from 'lucide-react';
import { useEditor } from '../editor';
const presets = ['#ffffff', '#f5f1ff', '#e8f6f1', '#fff3e5', '#f2f3f7', '#202036'];

export function SheetBackground() {
  const {
    doc,
    change
  } = useEditor();
  const background = doc.background ?? {
    mode: 'transparent' as const,
    color: '#f6f4fa'
  };
  return <section className="sheet-background">
    <div className="row">
      <strong>
        <Grid2X2 />Sheet background</strong>
      <small>{background.mode === 'transparent' ? 'Transparent PNG' : 'Solid color'}</small>
    </div>
    <div className="mode">
      <button aria-pressed={background.mode==='transparent'} className={background.mode === 'transparent' ? 'active' : ''} onClick={() => change({
        background: {
          ...background,
          mode: 'transparent'
        }
      })}>
        <Grid2X2 />Transparent
      </button>
      <button aria-pressed={background.mode==='solid'} className={background.mode === 'solid' ? 'active' : ''} onClick={() => change({
        background: {
          ...background,
          mode: 'solid'
        }
      })}>
        <Check />Color
      </button>
    </div>
    {background.mode === 'solid' && <div className="row">
      <label>Background color <input type="color" aria-label="Sheet background color" value={background.color} onChange={e => change({
        background: {
          mode: 'solid',
          color: e.target.value
        }
      })} />
      </label>
      <code>{background.color}</code>
    </div>}
    <div className="swatches">
      {presets.map(color =>
        <button key={color} aria-pressed={background.mode==='solid' && background.color===color} title={color} aria-label={'Sheet background ' + color} className={background.mode === 'solid' && background.color === color ? 'chosen' : ''} style={{
          background: color
        }} onClick={() => change({
          background: {
            mode: 'solid',
            color
          }
        })} />)}
    </div>
    <small>Background is included in the sheet PNG and stays out of cutline SVGs.</small>
  </section>;
}
