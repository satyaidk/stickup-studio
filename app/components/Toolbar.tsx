import { Sticker, Minus, Plus, Grid2X2, Maximize } from 'lucide-react';
import { useEditor } from '../editor';

export function Toolbar() {
  const {
    sheet,
    change,
    switchSheet,
    setZoom,
    zoom,
    fitView
  } = useEditor();
  return <div className="toolbar">
    <div className="mode">
      <button className={!sheet ? 'active' : ''} onClick={() => change({
        sheet: false
      })}>
        <Sticker />Single</button>
      <button className={sheet ? 'active' : ''} onClick={switchSheet}>
        <Grid2X2 />A4 sheet</button>
    </div>
    <div className="flex items-center">
      <button title="Zoom out" onClick={() => setZoom(Math.max(.05, zoom / 1.25))}>
        <Minus />
      </button>
      <button title="Fit preview" onClick={fitView}>
        <Maximize />{Math.round(zoom * 100)}%</button>
      <button title="Zoom in" onClick={() => setZoom(Math.min(12, zoom * 1.25))}>
        <Plus />
      </button>
    </div>
  </div>;
}
