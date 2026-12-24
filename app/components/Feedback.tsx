import {BatchProgress} from './BatchProgress'
import { X } from 'lucide-react';
import { useEditor } from '../editor';

export function Feedback() {
  const {
    busy,copied,pasteSticker,modal,
    progress,
    errorMessage,
    setError
  } = useEditor();
  return <>{busy && progress ? <BatchProgress label={busy} progress={progress}/> : busy && <div className="shade" role="status">
    <strong>{busy}…</strong>
  </div>}
    {copied&&!busy&&!modal&&<div className="copy-toast" role="status">Sticker copied<button onClick={pasteSticker}>Paste</button></div>}
    {errorMessage && <button role="alert" className="alert" onClick={() => setError('')}>{errorMessage}<X />
    </button>}</>;
}
