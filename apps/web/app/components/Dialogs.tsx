import { X } from 'lucide-react';
import { useEditor } from '../editor';
import { Selection } from '../Selection';
import Enhance from '../Enhance';
import { place } from '../packing';
import { PrintHelp } from './PrintHelp';
import { ProjectLibrary } from './ProjectLibrary';
import { ExportPanel } from './ExportPanel';

export function Dialogs() {
  const {
    modal,
    selectedItem,
    doc,
    open,
    change,
    items,
    split,
    sheet,
    gap,
    setError,
    edit,
    selectItem,
    setZoom,
    choose
  } = useEditor();
  return <>{modal === 'Enhance' && selectedItem ? <Enhance item={selectedItem} doc={doc} close={() => open('')} apply={(enhance, all) => {
    change({
      items: items.map(a => all || a === selectedItem ? {
        ...a,
        enhance
      } : a)
    });
    open('');
  }} /> : (modal === 'Crop' || modal === 'Extract') && selectedItem ? <Selection item={selectedItem} doc={doc} split={split} extract={modal === 'Extract'} close={() => open('')} apply={v => {
    const extract = modal === 'Extract';
    if (sheet && items.length > 1) {
      const placed = place(v, items, gap);
      if (!placed) return setError('No room. Select a smaller size.');
      edit(placed);
    } else if (extract) change({
      items: items.map(a => a === selectedItem ? v : a),
      sheet: false
    }); else edit(v);
    if (extract) {
      selectItem(v.id);
      setZoom(1);
    }
    choose(extract ? 'Outline' : 'Select');
    open('');
  }} /> : modal && <div className="shade">
    <div role="dialog">
      <div className="row">
        <h2>{modal}</h2>
        <button title="Close" onClick={() => open('')}>
          <X />
        </button>
      </div>{modal === 'Print help' ? <PrintHelp /> : modal === 'Open project' ? <ProjectLibrary /> : selectedItem && <ExportPanel />}
    </div>
  </div>}</>;
}
