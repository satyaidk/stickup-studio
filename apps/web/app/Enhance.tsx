import { useEffect, useState } from 'react';
import { X, SlidersHorizontal, Check } from 'lucide-react';
import { request } from './apiClient';
import { quality, type Item, type Project } from './model';
type Settings = NonNullable<Item['enhance']>;
type Props = {
  doc: Project;
  item: Item;
  close: () => void;
  apply: (settings: Settings | undefined, all: boolean) => void;
};
const presets = [{
  name: 'Gentle',
  noise: 20,
  sharp: 25
}, {
  name: 'Balanced',
  noise: 45,
  sharp: 50
}, {
  name: 'Crisp text',
  noise: 25,
  sharp: 75
}, {
  name: 'Noisy photo',
  noise: 75,
  sharp: 35
}];

export default function Enhance({
  doc,
  item,
  close,
  apply
}: Props) {
  const [settings, set] = useState<Settings>(item.enhance ?? {
    noise: 45,
    sharp: 50
  });
  const [proof, show] = useState({
    url: '',
    key: ''
  });
  const [error, fail] = useState('');
  const [split, slide] = useState(50);
  const [all, batch] = useState(false);
  const [zoom, magnify] = useState(1);
  const body = JSON.stringify({
    ...doc,
    mode: 'compare',
    items: [{
      ...item,
      enhance: settings
    }]
  });
  const [l, t, r, b] = item.crop;
  const w = Math.max(1, Math.round(item.asset.w * (1 - l - r))),
    h = Math.max(1, Math.round(item.asset.h * (1 - t - b)));
  useEffect(() => {
    let active = true,
      url = '';
    const timer = setTimeout(async () => {
      try {
        const blob = await (await request('render', JSON.parse(body))).blob();
        if (active) {
          url = URL.createObjectURL(blob);
          fail('');
          show({
            url,
            key: body
          });
        }
      } catch {
        if (active) fail('Preview unavailable. Try a smaller source.');
      }
    }, 240);
    return () => {
      active = false;
      clearTimeout(timer);
      if (url) URL.revokeObjectURL(url);
    };
  }, [body]);
  const ready = proof.key === body;
  const native = quality(item);
  return <div className="shade">
    <div className="picker" role="dialog" aria-label="Enhance print quality">
      <div className="row">
        <h2>
          <SlidersHorizontal />Enhance print quality</h2>
        <div className="flex items-center">{[1, 2, 3].map(z =>
          <button key={z} className={zoom === z ? 'active' : ''} onClick={() => magnify(z)}>{z === 1 ? 'Fit' : z + '×'}</button>)}<button title="Close" onClick={close}>
            <X />
          </button>
        </div>
      </div>
      <div className="pickbody">
        <div className="proof">
          <div className="row">
            <strong>Before</strong>
            <small aria-live="polite">{error || (!ready ? 'Processing…' : 'Drag to compare')}</small>
            <strong>After</strong>
          </div>
          <div className="source">
            <div className="comparison" style={{
              width: 'min(' + zoom * 100 + '%, ' + zoom * 48 * w / h + 'vh)',
              aspectRatio: w + '/' + h
            }}>
              {proof.url && <>
                <img alt="Original crop" src={proof.url} style={{
                  clipPath: 'inset(0 ' + (100 - split / 2) + '% 0 0)'
                }} />
                <img alt="Enhanced crop" src={proof.url} style={{
                  left: '-100%',
                  clipPath: 'inset(0 0 0 ' + (50 + split / 2) + '%)'
                }} />
                <span style={{
                  left: split + '%'
                }} />
                <input aria-label="Compare before and after" type="range" value={split} onChange={e => slide(+e.target.value)} />
              </>}
            </div>
          </div>
          <input type="range" aria-label="Comparison position" value={split} onChange={e => slide(+e.target.value)} />
          <small>Artwork only · {w} × {h} source pixels · {native} native PPI at current size</small>
        </div>
        <div className="instructions">
          <strong>Cleanup presets</strong>
          <div className="pair">{presets.map(p =>
            <button key={p.name} className={p.noise === settings.noise && p.sharp === settings.sharp ? 'active' : 'wide'} onClick={() => set({
              noise: p.noise,
              sharp: p.sharp
            })}>{p.name}</button>)}</div>
          {(['noise', 'sharp'] as const).map(k =>
            <label key={k}>{k === 'noise' ? 'Noise reduction' : 'Sharpening'} · {settings[k]}%
              <input type="range" value={settings[k]} onChange={e => set({
                ...settings,
                [k]: +e.target.value
              })} />
            </label>)}
          <small>Check lettering and thin edges. Too much cleanup can smooth details or create halos.</small>
          {native < doc.ppi && <small className="warning">For {doc.ppi} native PPI, reduce the artwork to about {(w * 25.4 / doc.ppi).toFixed(1)} × {(h * 25.4 / doc.ppi).toFixed(1)} mm or use a larger source.</small>}
          {doc.items.length > 1 && <label>
            <input type="checkbox" checked={all} onChange={e => batch(e.target.checked)} /> Apply to all {doc.items.length} stickers</label>}
          <button className="primary" disabled={!ready} onClick={() => apply(settings.noise || settings.sharp ? settings : undefined, all)}>
            <Check />Apply cleanup</button>
          <button onClick={() => apply(undefined, all)}>Remove cleanup</button>
          <small>HD and 4K PNG sizes are available under Export. Enlarging a file cannot restore missing detail.</small>
        </div>
      </div>
    </div>
  </div>;
}
