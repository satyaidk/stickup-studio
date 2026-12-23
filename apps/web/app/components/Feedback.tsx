import { X } from 'lucide-react';
import { useEditor } from '../editor';

export function Feedback() {
  const {
    busy,
    errorMessage,
    setError
  } = useEditor();
  return <>{busy && <div className="shade" role="status">
    <strong>{busy}…</strong>
  </div>}
    {errorMessage && <button role="alert" className="alert" onClick={() => setError('')}>{errorMessage}<X />
    </button>}</>;
}
