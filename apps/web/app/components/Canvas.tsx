import { useState } from 'react';
import { StickerActions, type Anchor } from './StickerActions';
import { Upload } from 'lucide-react';
import { useEditor } from '../editor';
import Surface from '../Surface';

export function Canvas() {
  const [anchor, show] = useState<Anchor>();
  const {
    sheet,
    background,
    rotatedWidth,
    rotatedHeight,
    scale,
    selectedIds,
    modal,
    busy,
    selectedItem,
    items,
    doc,
    browse,
    selectItem,
    panel,
    choose,
    edit,
    tool,
    radius,
    original,
    setError
  } = useEditor();
  return <>
    <div className="board" style={{
      width: Math.ceil((sheet ? 210 : rotatedWidth) * scale) + 60,
      height: Math.ceil((sheet ? 297 : rotatedHeight) * scale) + 60
    }}>
      <div className={sheet ? 'paper' : 'transparent'} style={sheet ? {
        width: 210 * scale,
        height: 297 * scale,
        background: background?.mode === 'solid' ? background.color : 'repeating-conic-gradient(#fff 0 25%,#e4e5ef 0 50%) 0/24px 24px'
      } : {}}>
        {sheet && <div className="guide" style={{
          inset: 5 * scale
        }} />}
        {!selectedItem && <button className="primary" onClick={browse}>
          <Upload />Upload image</button>}
        {(sheet ? items : selectedItem ? [selectedItem] : []).map(a =>
          <Surface key={a.id} actions={(expanded, x, y) => {
            if (a !== selectedItem) selectItem(a.id);
            if (tool !== 'Move' || panel === 'Arrange') choose('Select');
            show({
              id: a.id,
              x,
              y,
              expanded
            });
          }} doc={doc} i={a} marked={selectedIds.includes(a.id)} selected={selectedItem === a} select={additive => {
            selectItem(a.id, additive);
            if (panel === 'Arrange') choose('Select');
          }} scale={scale} update={v => edit(v, a)} tool={tool} radius={radius} original={original && a === selectedItem} fail={setError} />)}</div>
    </div>
    {anchor && !modal && !busy && anchor.id === selectedItem?.id && <StickerActions anchor={anchor} show={show} />}
  </>;
}
