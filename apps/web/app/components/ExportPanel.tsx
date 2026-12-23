import { useEditor } from '../editor';

export function ExportPanel() {
  const {
    ppi,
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
    <p>RGBA PNG · {ppi} PPI · Resampled to size. Use sRGB originals. Profiles are omitted.</p>
    {warning && <p className="warning">Some artwork is below target. Enlarging pixels cannot recover missing detail.</p>}
    <p>Selected sticker includes the border and rotation. A4 clips anything outside the page.</p>
    <button className="primary" onClick={() => download(false)}>Selected sticker · {rotatedWidth.toFixed(1)} × {rotatedHeight.toFixed(1)} mm</button>
    <p>High-resolution PNG · selected sticker</p>
    <div className="pair">{[1920, 3840].map(px => {
      const f = px / Math.max(rotatedWidth, rotatedHeight);
      return <button className="wide" key={px} onClick={() => download(false, px === 1920 ? 'hd' : 'fourK')}>{px === 1920 ? 'HD' : '4K'} · {Math.max(1, Math.round(rotatedWidth * f))} × {Math.max(1, Math.round(rotatedHeight * f))} px</button>;
    })}</div>
    <small>Resampled at the same physical size. Native detail remains {nativePpi} PPI. For A4, change the print target up to 600 PPI.</small>
    <button className="wide" onClick={() => trace()}>Exterior cutline SVG</button>
    {sheet && <button className="wide" disabled={conflict} onClick={() => trace(true)}>A4 cutlines SVG · all stickers</button>}
    {sheet && <button className="wide" disabled={conflict} onClick={() => download(true)}>A4 sheet · {Math.round(210 * ppi / 25.4)} × {Math.round(297 * ppi / 25.4)} px</button>}</>;
}
