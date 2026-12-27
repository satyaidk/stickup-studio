import {useState} from 'react';
import {Download,FileImage,Scissors} from 'lucide-react';
import {Field} from './Field';
import {paperName} from '../model';
import { useEditor } from '../editor';

export function ExportPanel() {
  const {
    doc, paper, ppi, selectedIds,
    warning,
    rotatedWidth,
    rotatedHeight,
    download, downloadPdf,
    nativePpi,
    trace,
    sheet,
    conflict
  } = useEditor();
  const [cutlines,setCutlines]=useState(false);
  const [registration,setRegistration]=useState(false);
  const [bleed,setBleed]=useState(0);
  return <div className="export-panel">
    {sheet && <div className="export-group">
      <strong>{paperName(paper)} sheet · Page {(doc.pageIndex ?? 0)+1} of {(doc.otherPages?.length ?? 0)+1} · {paper.width} × {paper.height} mm</strong>
      {doc.items.some(i=>i.hidden) && <small>Hidden layers are excluded from PNG and SVG.</small>}
      <small>{Math.round(paper.width * ppi / 25.4)} × {Math.round(paper.height * ppi / 25.4)} px at {ppi} PPI. Artwork outside the page is clipped.</small>
      {conflict && <span className="warning">Use Arrange to fix spacing before exporting the sheet.</span>}
      <button className="primary export-primary" disabled={conflict} onClick={()=>downloadPdf(true,{cutlines,registration,bleed})}>
        <Download/>Download all pages as PDF
      </button>
      <button className="wide" disabled={conflict} onClick={() => download(true)}><FileImage/>Download this page as PNG</button>
      <details className="export-options">
        <summary>Cutting files</summary>
        <button className="wide" disabled={conflict} onClick={() => trace(true)}><Scissors/>Sheet cutlines SVG · visible stickers</button>
        <button className="wide" disabled={conflict} onClick={()=>trace(true,true)}>Sheet artwork and cutlines SVG</button>
      </details>
      <details className="export-options">
        <summary>PDF print options</summary>
        <label><input type="checkbox" checked={cutlines} onChange={e=>setCutlines(e.target.checked)}/> Include vector cutlines</label>
        <label><input type="checkbox" checked={registration} onChange={e=>setRegistration(e.target.checked)}/> Include corner registration marks</label>
        <Field label="Sticker bleed (mm)" value={bleed} min={0} max={3} on={setBleed}/>
        <small>Bleed extends edge colors past the cut. Corner marks reserve 6 mm along the sheet edges.</small>
      </details>
      <small>Print the PDF at actual size. Use SVG for cutters that require a separate cut file.</small>
    </div>}
    {selectedIds.length===1 && <div className="export-group">
    <strong>Selected sticker · {rotatedWidth.toFixed(1)} × {rotatedHeight.toFixed(1)} mm</strong>
    <small>Includes borders and rotation. PNG uses {ppi} PPI. Use sRGB originals as color profiles are omitted.</small>
    {warning && <p className="warning">Some artwork is below target. Enlarging pixels cannot recover missing detail.</p>}
    <button className={sheet?'wide':'primary export-primary'} onClick={() => download(false)}><FileImage/>Download sticker PNG</button>
    <button className="wide" onClick={()=>downloadPdf(false)}>Download sticker PDF</button>
    <details className="export-options">
      <summary>Cutting files</summary>
      <button className="wide" onClick={() => trace()}><Scissors/>Exterior cutline SVG</button>
      <button className="wide" onClick={()=>trace(false,true)}>Sticker artwork and cutline SVG</button>
    </details>
    <details className="export-options"><summary>More PNG sizes</summary>
    <div className="pair">{[1920, 3840].map(px => {
      const f = px / Math.max(rotatedWidth, rotatedHeight);
      return <button className="wide" key={px} onClick={() => download(false, px === 1920 ? 'hd' : 'fourK')}>{px === 1920 ? 'HD' : '4K'} · {Math.max(1, Math.round(rotatedWidth * f))} × {Math.max(1, Math.round(rotatedHeight * f))} px</button>;
    })}</div>
    <small>Resampled at the same physical size. Native detail remains {nativePpi} PPI. For sheets, change the print target up to 600 PPI.</small>
    </details>
    </div>}
    {selectedIds.length!==1 && <p>Select one sticker to export its artwork separately.</p>}
  </div>;
}
