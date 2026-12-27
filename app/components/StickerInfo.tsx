import { Copy, Trash2 } from 'lucide-react';
import { useEditor } from '../editor';

export function StickerInfo() {
  const {
    selectedItem, selectedIds, selectItem, copySticker,
    selectedIndex,nativePpi,ppi,
    duplicate,
    remove
  } = useEditor();
  if (!selectedItem) return null;
  if (selectedIds.length>1) return <article className="selection-summary">
    <div className="row">
      <strong aria-live="polite">{selectedIds.length} stickers selected</strong>
      <button className="link" onClick={copySticker}>Copy</button>
    </div>
    <div className="pair">
      <button className="wide" onClick={duplicate}><Copy/>Duplicate {selectedIds.length}</button>
      <button className="wide warning" onClick={remove}><Trash2/>Delete {selectedIds.length}</button>
    </div>
    <button className="link" onClick={()=>selectItem(selectedItem.id)}>Edit only sticker {selectedIndex+1}</button>
  </article>;
  return <article className="sticker-info">
    <div className="row">
      <div className="sticker-identity">
        <span className="sticker-thumbnail" aria-hidden="true"
          style={{backgroundImage:'url(/api/assets?id='+selectedItem.asset.id+')'}}/>
        <div>
          <strong>{selectedItem.layerName ?? 'Sticker '+(selectedIndex+1)}</strong>
          <small className={nativePpi<ppi?'warning':''}>{nativePpi} native PPI{nativePpi<ppi?' · Below print target':''}</small>
        </div>
      </div>
      <button title="Duplicate" onClick={duplicate}>
        <Copy />
      </button>
      <button title="Delete" onClick={remove}>
        <Trash2 />
      </button>
    </div>
    <small>{Math.round(selectedItem.asset.w * (1 - selectedItem.crop[0] - selectedItem.crop[2]))} × {Math.round(selectedItem.asset.h * (1 - selectedItem.crop[1] - selectedItem.crop[3]))} px · {Math.ceil(selectedItem.asset.bytes / 1024)} KB · {selectedItem.asset.alpha ? 'Alpha' : 'Opaque'}</small>
  </article>;
}
