import { ArrowUp, ArrowDown } from 'lucide-react';
import { useEditor } from '../editor';

export function LayersPanel() {
  const {
    items,
    selectedIndex,
    selectedIds,
    selectedItem,
    layer,
    selectItem
  } = useEditor();
  if (!selectedItem) return null;
  return <article>
    <div className="row">
      <button disabled={selectedIndex === items.length - 1} onClick={() => layer(selectedIndex + 1)}>
        <ArrowUp />Forward</button>
      <button disabled={!selectedIndex} onClick={() => layer(selectedIndex - 1)}>
        <ArrowDown />Back</button>
    </div>
    <small>{selectedIds.length} selected - tick to select multiple stickers</small>
    {items.map((a, n) =>
      <div className="layer-choice" key={a.id}><input aria-label={'Select sticker '+(n+1)} type="checkbox" checked={selectedIds.includes(a.id)} onChange={()=>selectItem(a.id,true)}/><button className={'wide ' + (a === selectedItem ? 'active' : '')} onClick={e => selectItem(a.id,e.shiftKey||e.ctrlKey||e.metaKey)}>Sticker {n + 1}</button></div>).reverse()}</article>;
}
