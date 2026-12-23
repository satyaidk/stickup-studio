import { Upload } from 'lucide-react';
import { useEditor } from '../editor';
import Surface from '../Surface';

export function Canvas() {
  const {
    sheet,
    rotatedWidth,
    rotatedHeight,
    scale,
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
  return <div className="board" style={{
    width: Math.ceil((sheet ? 210 : rotatedWidth) * scale) + 60,
    height: Math.ceil((sheet ? 297 : rotatedHeight) * scale) + 60
  }}>
    <div className={sheet ? 'paper' : 'transparent'} style={sheet ? {
      width: 210 * scale,
      height: 297 * scale
    } : {}}>
      {sheet && <div className="guide" style={{
        inset: 5 * scale
      }} />}
      {!selectedItem && <button className="primary" onClick={browse}>
        <Upload />Upload image</button>}
      {(sheet ? items : selectedItem ? [selectedItem] : []).map(a =>
        <Surface key={a.id} doc={doc} i={a} selected={selectedItem === a} select={() => {
          selectItem(a.id);
          if (panel === 'Arrange') choose('Select');
        }} scale={scale} update={v => edit(v, a)} tool={tool} radius={radius} original={original && a === selectedItem} fail={setError} />)}</div>
  </div>;
}
