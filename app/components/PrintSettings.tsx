import {PaperSettings} from './PaperSettings';
import { Printer } from 'lucide-react';
import { Field } from './Field';
import { useEditor } from '../editor';

export function PrintSettings() {
  const {
    ppi, sheet,
    change,
    selectedItem,
    nativePpi,
    open
  } = useEditor();
  return <article>
    <strong>
      <Printer />Print settings</strong>
    {sheet&&<PaperSettings/>}
    <Field label="Target resolution (PPI)" value={ppi} min={72} max={600} on={v => change({
      ppi: Math.round(v)
    })} />
    {!selectedItem && <small>Pixels per inch (PPI) sets the export resolution. Preview zoom keeps the print size unchanged.</small>}
    {selectedItem && <p className={nativePpi < ppi ? 'warning' : ''}>{nativePpi} native PPI · {nativePpi >= ppi ? 'Good' : nativePpi < ppi / 2 ? 'Very low detail' : 'Below target'}</p>}
    <button className="link" onClick={() => open('Print help')}>Home printing guide</button>
  </article>;
}
