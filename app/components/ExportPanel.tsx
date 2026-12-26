import { useEditor } from '../editor';

export function ExportPanel() {
  const {
    doc, ppi, selectedIds,
    warning,
    rotatedWidth,
    rotatedHeight,
    download,
    nativePpi,
    trace,
    sheet,
    conflict
  } = useEditor();
  return <>
    {sheet && <div className="export-group">
      <strong>A4 sheet · Page {(doc.pageIndex ?? 0)+1} of {(doc.otherPages?.length ?? 0)+1} · 210 × 297 mm</strong>
      {doc.items.some(i=>i.hidden) && <small>Hidden layers are excluded from PNG and SVG.</small>}
      <small>{Math.round(210 * ppi / 25.4)} × {Math.round(297 * ppi / 25.4)} px at {ppi} PPI. Artwork outside the page is clipped.</small>
      {conflict && <span className="warning">Use Arrange to fix spacing before exporting the sheet.</span>}
      <button className="primary" disabled={conflict} onClick={() => download(true)}>Download this page as PNG</button>
      <button className="wide" disabled={conflict} onClick={() => trace(true)}>A4 cutlines SVG · visible stickers</button>
    </div>}
    {selectedIds.length===1 && <div className="export-group">
    <strong>Selected sticker · {rotatedWidth.toFixed(1)} × {rotatedHeight.toFixed(1)} mm</strong>
    <small>Includes borders and rotation. PNG uses {ppi} PPI. Use sRGB originals as color profiles are omitted.</small>
    {warning && <p className="warning">Some artwork is below target. Enlarging pixels cannot recover missing detail.</p>}
    <button className={sheet?'wide':'primary'} onClick={() => download(false)}>Download sticker PNG</button>
    <button className="wide" onClick={() => trace()}>Exterior cutline SVG</button>
    <details><summary>More PNG sizes</summary>
    <div className="pair">{[1920, 3840].map(px => {
      const f = px / Math.max(rotatedWidth, rotatedHeight);
      return <button className="wide" key={px} onClick={() => download(false, px === 1920 ? 'hd' : 'fourK')}>{px === 1920 ? 'HD' : '4K'} · {Math.max(1, Math.round(rotatedWidth * f))} × {Math.max(1, Math.round(rotatedHeight * f))} px</button>;
    })}</div>
    <small>Resampled at the same physical size. Native detail remains {nativePpi} PPI. For A4, change the print target up to 600 PPI.</small>
    </details>
    </div>}
    {selectedIds.length!==1 && <p>Select one sticker to export its artwork separately.</p>}
  </>;
}
