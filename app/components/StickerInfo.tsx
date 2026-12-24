import { Copy, Trash2 } from 'lucide-react';
import { useEditor } from '../editor';

export function StickerInfo() {
  const {
    selectedItem,
    selectedIndex,
    duplicate,
    remove
  } = useEditor();
  if (!selectedItem) return null;
  return <article>
    <div className="row">
      <strong>Sticker {selectedIndex + 1}</strong>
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
