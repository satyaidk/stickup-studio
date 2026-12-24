import {BatchProgress} from './BatchProgress'
import { X } from 'lucide-react';
import { useEditor } from '../editor';

export function Feedback() {
  const {
    busy,copied,pasteSticker,modal,clipboard,
    progress, draftFailed, retryDraft,
    errorMessage,
    setError
  } = useEditor();
  return <>{busy && progress ? <BatchProgress label={busy} progress={progress}/> : busy && <div className="shade" role="status">
    <strong>{busy}…</strong>
  </div>}
    {copied&&!busy&&!modal&&<div className="copy-toast" role="status">{clipboard && clipboard.length>1 ? clipboard.length+' stickers copied':'Sticker copied'}<button onClick={pasteSticker}>Paste</button></div>}
    {draftFailed && !busy && !errorMessage && !modal &&
      <div role="alert"><button className="alert" onClick={()=>void retryDraft()}>Draft failed. Retry local save</button></div>}
    {errorMessage && <div role="alert"><button className="alert" onClick={() => setError('')}>{errorMessage}<X />
    </button></div>}</>;
}
