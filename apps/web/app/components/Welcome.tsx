import { Grid2X2, ImagePlus } from 'lucide-react';
import { useEditor } from '../editor';
import Flower from '../Flower';

export function Welcome() {
  const {
    browse,
    switchSheet
  } = useEditor();
  return <div className="empty">
    <Flower />
    <h1>Make your first sticker</h1>
    <p>Drop an image here or choose one from your device.</p>
    <button className="primary" onClick={browse}>
      <ImagePlus />Upload image</button>
    <small>PNG, JPG or WebP · Up to 10 MB</small>
    <button className="link" onClick={switchSheet}>
      <Grid2X2 />Start an A4 sticker sheet</button>
  </div>;
}
