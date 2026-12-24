import { SlidersHorizontal, SquareDashed } from 'lucide-react';
import { useEditor } from '../editor';
import { StickerInfo } from './StickerInfo';
import { PrintSettings } from './PrintSettings';
import { SelectPanel } from './SelectPanel';
import { MaskPanel } from './MaskPanel';
import { OutlinePanel } from './OutlinePanel';
import { ArrangePanel } from './ArrangePanel';
import { LayersPanel } from './LayersPanel';

export function Inspector() {
  const {
    panel,
    selectedItem
  } = useEditor();
  return <aside>
    <h2>
      <SlidersHorizontal />{panel === 'Select' ? 'Properties' : panel}</h2>
    {!selectedItem ? <div className="placeholder">
      <SquareDashed />
      <h3>No sticker selected</h3>
      <p>Upload an image to adjust its size, background and outline.</p>
    </div> : <>
      <StickerInfo />
      {panel === 'Select' && <SelectPanel />}
      {panel === 'Mask' && <MaskPanel />}
      {panel === 'Outline' && <OutlinePanel />}
      {panel === 'Arrange' && <ArrangePanel />}
      {panel === 'Layers' && <LayersPanel />}
    </>}<PrintSettings />
  </aside>;
}
