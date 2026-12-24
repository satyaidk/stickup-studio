import { ArrowUp, ArrowDown } from 'lucide-react';
import { useEditor } from '../editor';

export function LayersPanel() {
  const {
    items,
    selectedIndex,
    selectedIds,
    selectedItem,
    layer,
    selectItem, selectAll, sheet
  } = useEditor();

  return <article className="layers-list">
    {selectedItem && selectedIds.length===1 && <div className="row">
      <button disabled={selectedIndex === items.length - 1} onClick={() => layer(selectedIndex + 1)}>
        <ArrowUp />Forward</button>
      <button disabled={!selectedIndex} onClick={() => layer(selectedIndex - 1)}>
        <ArrowDown />Back</button>
    </div>}
    {sheet && <div className="row">
      <small>{selectedIds.length} of {items.length} selected</small>
      {selectedIds.length===items.length
        ? <button className="link" onClick={()=>selectItem('')}>Clear selection</button>
        : <button className="link" onClick={selectAll}>Select all</button>}
    </div>}
    {items.map((a, n) =>
      <div className="layer-choice" key={a.id}><input aria-label={'Select sticker '+(n+1)} type="checkbox" checked={selectedIds.includes(a.id)} onChange={()=>selectItem(a.id,true)}/><button aria-pressed={selectedIds.includes(a.id)} className={'wide ' + (selectedIds.includes(a.id) ? 'active' : '')} onClick={e => selectItem(a.id,e.shiftKey||e.ctrlKey||e.metaKey)}>Sticker {n + 1}</button></div>).reverse()}</article>;
}
