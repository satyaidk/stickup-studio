import { RotateCw } from 'lucide-react'

const directions = ['nw', 'ne', 'sw', 'se', 'n', 's', 'w', 'e']

export function Handles({ crop = false, angle = 0, below = false, compact = false }) {
  return <>
    {directions.map(direction => (
      <i key={direction} className={direction}
        data-kind={crop ? direction : undefined}
        data-handle={crop ? undefined : direction}
        title={crop ? 'Trim edge' : direction.length === 1 ? 'Stretch one side' : 'Resize proportionally'} />
    ))}
    {!crop && <span data-handle="rotate" className={'rotate-grip' + (below ? ' below' : '')}
      title="Rotate · hold Shift for 15° steps">
      <RotateCw style={{ transform: 'rotate(' + -angle + 'deg)' }} />
    </span>}
    {!crop && !compact && <span className="angle-badge" style={{ transform: 'translate(-50%,-50%) rotate(' + -angle + 'deg)' }}>
      {Math.round(angle * 10) / 10}°
    </span>}
  </>
}
