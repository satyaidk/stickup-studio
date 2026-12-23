import { Upload, MousePointer2, Crop, Layers, Blend, ScanLine, Grid2X2, Scissors, Sparkles } from 'lucide-react';
import { useEditor } from '../editor';
const tools = [['Select', MousePointer2], ['Upload', Upload], ['Extract', Scissors], ['Crop', Crop], ['Mask', Blend], ['Enhance', Sparkles], ['Outline', ScanLine], ['Arrange', Grid2X2], ['Layers', Layers]] as const;

export function ToolRail() {
  const {
    panel,
    browse,
    choose
  } = useEditor();
  return <nav>{tools.map(([name, Icon]) =>
    <button key={name} className={panel === name ? 'active' : ''} onClick={() => name === 'Upload' ? browse() : choose(name)}>
      <Icon />{name}</button>)}</nav>;
}
