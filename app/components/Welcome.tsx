import { Grid2X2, ImagePlus, History } from 'lucide-react';
import { useEditor } from '../editor';
import Flower from '../Flower';

export function Welcome() {
  const {
    browse, drafts, library, libraryError,
    switchSheet
  } = useEditor();
  return <div className="empty">
    {!!drafts.length && <button className="resume-draft" onClick={library}>
      <History/>Review {drafts.length} recovery {drafts.length===1?'draft':'drafts'}
    </button>}
    {libraryError && <button className="link" onClick={library}>Retry checking local drafts</button>}
    <Flower />
    <h1>Make a sticker</h1>
    <p>Drop your artwork here or choose a file.</p>
    <button className="primary" onClick={browse}>
      <ImagePlus />Upload image</button>
    <small>PNG, JPG or WebP · Up to 10 MB</small>
    <button className="link" onClick={switchSheet}>
      <Grid2X2 />Start with an A4 sheet</button>
  </div>;
}
