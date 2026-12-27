import {PageManager} from './PageBar'
import {CustomSize} from './CustomSize'
import {updateTargets} from '../scope'
import { X } from 'lucide-react';
import { useEditor } from '../editor';
import { Selection } from '../Selection';
import Enhance from '../Enhance';
import { place } from '../packing';
import { PrintHelp } from './PrintHelp';
import { ProjectLibrary } from './ProjectLibrary';
import { ExportPanel } from './ExportPanel';
import {DesignDialog} from './DesignDialog';

export function Dialogs() {
  const {
    modal,
    selectedIds,
    selectedItem,
    doc,
    open,
    change,
    applyBatch,
    items,
    split,
    sheet,
    gap, paper,
    setError,
    edit,
    selectItem,
    setZoom,
    choose
  } = useEditor();
  if(modal==='Custom size'&&selectedItem)return <CustomSize item={selectedItem}/>
  if(modal==='New design'||modal==='Edit design')return <DesignDialog item={modal==='Edit design'?selectedItem:undefined}/>
  return <>{modal === 'Enhance' && selectedItem ? <Enhance item={selectedItem} doc={doc} close={() => open('')} apply={(enhance, scope) => {
    const patch={items:updateTargets(items,selectedItem,selectedIds,scope,{enhance})}
    if(scope==='one')change(patch)
    else applyBatch(patch,enhance?'Enhancing stickers':'Restoring stickers')
    open('');
  }} /> : (modal === 'Crop' || modal === 'Extract') && selectedItem ? <Selection item={selectedItem} doc={doc} split={split} extract={modal === 'Extract'} close={() => open('')} apply={v => {
    const extract = modal === 'Extract';
    if (sheet) {
      const placed = place(v, items, gap, true, paper);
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
    <div role="dialog" aria-label={modal} className={modal==='Export artwork'?'export-dialog':undefined}>
      <div className="row">
        <h2>{modal}</h2>
        <button title="Close" onClick={() => open('')}>
          <X />
        </button>
      </div>{modal === 'Sheet pages' ? <PageManager /> : modal === 'Print help' ? <PrintHelp /> : modal === 'Open project' ? <ProjectLibrary /> : modal==='Export artwork' && !!items.length && <ExportPanel />}
    </div>
  </div>}</>;
}
