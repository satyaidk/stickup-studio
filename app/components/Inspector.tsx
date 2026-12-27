import { SlidersHorizontal, X } from 'lucide-react';
import { useEditor } from '../editor';
import { StickerInfo } from './StickerInfo';
import { SheetBackground } from './SheetBackground';
import { PrintSettings } from './PrintSettings';
import { SelectPanel } from './SelectPanel';
import { MaskPanel } from './MaskPanel';
import { OutlinePanel } from './OutlinePanel';
import { ArrangePanel } from './ArrangePanel';
import { LayersPanel } from './LayersPanel';

export function Inspector({close}:{close:()=>void}) {
  const {
    panel, sheet, paper, open, items, selectedIds,
    selectedItem
  } = useEditor();
  return <aside id="properties" tabIndex={-1} aria-label="Sticker properties">
    <div className="inspector-heading">
      <h2><SlidersHorizontal aria-hidden="true"/>{panel==='Select'?'Sticker properties':panel==='Mask'?'Background':panel==='Outline'?'Border & cutline':panel==='Arrange'?'Sheet layout':panel}</h2>
      <button className="close-panel" title="Close properties" aria-label="Close properties" onClick={close}><X /></button>
    </div>
    {sheet && selectedIds.length<=1 && <button className="sheet-options" onClick={()=>open('Sheet pages')}>Manage sheet pages</button>}
    {!selectedItem && items.length ? <div className="placeholder">
      <strong>{items.length} {items.length===1?'sticker':'stickers'} on this page</strong>
      <p>Select artwork on the sheet or use Layers to edit several stickers.</p>
    </div> : !selectedItem ? <div className="placeholder">
      <strong>{sheet ? 'Sticker sheet' : 'Single sticker'}</strong>
      <p>{sheet ? `${paper.width} × ${paper.height} mm with ${paper.margin} mm margins. Add artwork to arrange your sheet.` : 'Set the finished size, remove the background and add a border after you upload.'}</p>
    </div> : <>
      <StickerInfo />
      {panel === 'Select' && (selectedIds.length>1 ? <LayersPanel/> : <SelectPanel />)}
      {panel === 'Mask' && <MaskPanel />}
      {panel === 'Outline' && <OutlinePanel />}
    </>}
    {panel==='Layers' && items.length>0 && <LayersPanel/>}
    {panel==='Arrange' && (sheet || items.length>0) && <ArrangePanel />}
    {sheet && !selectedItem && panel!=='Arrange' && <SheetBackground />}
    {panel==='Select' && <PrintSettings />}
  </aside>;
}
