import { Scaling, Crop, Blend, ScanLine, Scissors, Link2, Sparkles } from 'lucide-react';
import { Field } from './Field';
import { useEditor } from '../editor';

export function SelectPanel() {
  const {
    selectedItem,
    open,
    choose,
    unit,
    setUnits,
    edit,
    sheet, paper
  } = useEditor();
  if (!selectedItem) return null;
  return <article className="artwork-controls">
    {selectedItem.design && <button className="primary" onClick={()=>open('Edit design')}>Edit design</button>}
    <div className="row">
      <strong>
        <Link2 />Artwork size</strong>
      <select aria-label="Units" value={unit} onChange={e => setUnits(+e.target.value)}>
        <option value="1">mm</option>
        <option value="10">cm</option>
        <option value="25.4">in</option>
      </select>
    </div>
    <div className="pair">{(['w', 'h'] as const).map(a =>
      <Field key={a} label={a === 'w' ? 'Width' : 'Height'} value={selectedItem[a] / unit} min={1 / unit} max={500 / unit} on={v => {
        const f = v * unit / selectedItem[a];
        edit({
          w: selectedItem.w * f,
          h: selectedItem.h * f
        });
      }} />)}</div>
    <button className="wide size-action" onClick={()=>open('Custom size')}><Scaling/>Set finished size</button>
    <div className="artwork-quick-tools">
      <button className="wide" onClick={()=>choose('Crop')}><Crop/>Crop</button>
      <button className="wide" onClick={()=>choose('Mask')}><Blend/>Background</button>
      <button className="wide" onClick={()=>choose('Outline')}><ScanLine/>Border</button>
    </div>
    <details className="artwork-transform">
      <summary>Position, rotation &amp; flip</summary>
      {sheet && <div className="pair">
        <Field label="Center X (mm)" value={selectedItem.x} max={paper.width} on={x=>edit({x})}/>
        <Field label="Center Y (mm)" value={selectedItem.y} max={paper.height} on={y=>edit({y})}/>
      </div>}
      <Field label="Rotation (°)" min={-360} max={360} value={selectedItem.angle} on={angle=>edit({angle})}/>
      <div className="row">
        {[-90, 0, 90].map(step => (
          <button key={step} onClick={() => edit({angle: step ? (selectedItem.angle + step + 720) % 360 : 0})}>
            {step === 0 ? 'Reset' : step > 0 ? '+90°' : '−90°'}
          </button>
        ))}
      </div>
      <div className="pair">
        <button aria-pressed={!!selectedItem.flipX} onClick={()=>edit({flipX:!selectedItem.flipX})}>Flip horizontally</button>
        <button aria-pressed={!!selectedItem.flipY} onClick={()=>edit({flipY:!selectedItem.flipY})}>Flip vertically</button>
      </div>
      <small>Drag corner handles to resize. Hold Shift while rotating to snap every 15°.</small>
    </details>
    <details className="artwork-transform">
      <summary>Extract &amp; enhance</summary>
      <button className="wide" onClick={()=>choose('Extract')}><Scissors/>Extract stickers</button>
      <button className="wide" onClick={()=>choose('Enhance')}><Sparkles/>{selectedItem.enhance?'Adjust enhancement':'Enhance print quality'}</button>
    </details>
  </article>;
}
