import { useState } from 'react';
import { StickerActions, type Anchor } from './StickerActions';
import { ClipboardPaste, Upload } from 'lucide-react';
import { useEditor } from '../editor';
import Surface from '../Surface';

export function Canvas() {
  const [offset, previewMove] = useState<{id:string,dx:number,dy:number}>();
  const [anchor, show] = useState<Anchor>();
  const {
    showSheet:sheet, moveSelection,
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
    browse, clipboard, pasteSticker,
    selectItem,
    panel,
    choose,
    edit,
    tool,
    radius,
    softness,
    original,
    setError
  } = useEditor();
  return <>
    <div className="board" style={{
      width: Math.ceil((sheet ? 210 : rotatedWidth) * scale) + 60,
      height: Math.ceil((sheet ? 297 : rotatedHeight) * scale) + 60
    }}>
      <div onPointerDown={e=>{
        if (sheet && e.target===e.currentTarget) {selectItem(''); show(undefined)}
      }} className={sheet ? 'paper' : 'transparent'} style={sheet ? {
        width: 210 * scale,
        height: 297 * scale,
        background: background?.mode === 'solid' ? background.color : 'repeating-conic-gradient(#fff 0 25%,#e4e5ef 0 50%) 0/24px 24px'
      } : {}}>
        {sheet && <div className="guide" style={{
          inset: 5 * scale
        }} />}
        {!items.length && <div className="blank-actions">
          <button className="primary" aria-label="Upload image" title="Upload image" onClick={browse}>
            <Upload />{210*scale>=126 && 'Upload image'}</button>
          {clipboard && <button className="wide" aria-label="Paste copied stickers" title="Paste copied stickers" onClick={pasteSticker}>
            <ClipboardPaste />{210*scale>=100 && 'Paste '+clipboard.length}</button>}
        </div>}
        {(sheet ? items : selectedItem ? [selectedItem] : []).map(a =>
          <Surface key={a.id} actions={(expanded, x, y) => {
            if (!selectedIds.includes(a.id)) selectItem(a.id);
            if (tool !== 'Move' || panel === 'Arrange') choose('Select');
            show({
              id: selectedIds.includes(a.id) && selectedItem ? selectedItem.id : a.id,
              x,
              y,
              expanded
            });
          }} doc={sheet===doc.sheet?doc:{...doc,sheet}} i={a}
          group={selectedIds.length>1 && selectedIds.includes(a.id)}
          offset={offset && offset.id!==a.id && selectedIds.includes(a.id)?offset:undefined}
          previewMove={previewMove} moveSelection={moveSelection}
          marked={selectedIds.includes(a.id)} selected={selectedItem === a} select={additive => {
            selectItem(a.id, additive);
            if (panel === 'Arrange') choose('Select');
          }} scale={scale} update={v => edit(v, a)} tool={tool} radius={radius} softness={softness} original={original && a === selectedItem} fail={setError} />)}</div>
    </div>
    {anchor && !modal && !busy && anchor.id === selectedItem?.id && <StickerActions anchor={anchor} show={show} />}
  </>;
}
