import { Sticker, Minus, Plus, Grid2X2, Maximize } from 'lucide-react';
import { useEditor } from '../editor';

export function Toolbar() {
  const {
    selectedItem, sheet,
    focusSticker, showSheet,
    switchSheet,
    setZoom,
    zoom,
    fitView
  } = useEditor();
  return <div className="toolbar">
    <div className="mode">
      <button aria-pressed={!showSheet} disabled={sheet && !selectedItem}
        title={sheet && !selectedItem?'Select a sticker to focus on it':'Focus on one sticker'}
        className={!showSheet ? 'active' : ''} onClick={focusSticker}>
        <Sticker />Single</button>
      <button aria-pressed={showSheet} className={showSheet ? 'active' : ''} onClick={switchSheet}>
        <Grid2X2 />{sheet && !showSheet?'Back to sheet':'Sticker sheet'}</button>
    </div>
    <div className="flex items-center" hidden={!selectedItem && !sheet}>
      <button title="Zoom out" onClick={() => setZoom(Math.max(.05, zoom / 1.25))}>
        <Minus />
      </button>
      <button title="Fit preview" aria-label={`Fit preview, currently ${Math.round(zoom*100)}%`} onClick={fitView}>
        <Maximize />{Math.round(zoom * 100)}%</button>
      <button title="Zoom in" onClick={() => setZoom(Math.min(12, zoom * 1.25))}>
        <Plus />
      </button>
    </div>
  </div>;
}
