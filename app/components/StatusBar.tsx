import { File } from 'lucide-react';
import { useEditor } from '../editor';

export function StatusBar() {
  const {
    selectedIds,
    conflict,
    sheet,
    items,
    selectedItem,
    nativePpi,
    ppi
  } = useEditor();
  return <footer aria-label="Print information">{conflict && <span className="warning">Check spacing · use Arrange</span>}<span>
    <File />{sheet ? 'Sheet · ' + items.length + (items.length === 1 ? ' sticker' : ' stickers') : 'Single sticker'}</span>
    {selectedIds.length>1&&<strong>{selectedIds.length} selected</strong>}
    <span>{selectedItem ? selectedItem.w.toFixed(1) + ' × ' + selectedItem.h.toFixed(1) + ' mm art' : ''}</span>
    <span className="ml-auto">{selectedItem ? nativePpi + ' native PPI' : 'Target ' + ppi + ' PPI'}</span>
  </footer>;
}
