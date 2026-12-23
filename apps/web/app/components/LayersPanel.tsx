import { ArrowUp, ArrowDown } from 'lucide-react';
import { useEditor } from '../editor';

export function LayersPanel() {
  const {
    items,
    selectedIndex,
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
    {items.map((a, n) =>
      <button key={a.id} className={'wide ' + (a === selectedItem ? 'active' : '')} onClick={() => selectItem(a.id)}>Sticker {n + 1}</button>).reverse()}</article>;
}
