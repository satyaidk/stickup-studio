import { Field } from './Field'

type Props = {
  name: string
  color: string
  width: number
  max: number
  onWidth: (value:number) => void
  onColor: (value:string) => void
}

export function RingControls({name,color,width,max,onWidth,onColor}: Props) {
  return <>
    <div className="row">
      <strong>{name}</strong>
      <input aria-label={name+' color'} type="color" value={color} onChange={e=>onColor(e.target.value)} />
      <code>{color}</code>
    </div>
    <div className="swatches">
      {['#ffffff','#161621','#ff4382','#ffb638','#6b4aff','#16b697'].map(value =>
        <button aria-pressed={value===color} title={name+' '+value} key={value} onClick={()=>onColor(value)}
          style={{background:value}} className={value===color?'chosen':''}/>)}
    </div>
    <Field label={name+' thickness (mm)'} max={max} value={width} on={onWidth}/>
    <div className="row">
      {[0,0.5,1,2,3].map(n=><button key={n} className={width===n?'active':''} onClick={()=>onWidth(n)}>{n||'Off'}</button>)}
    </div>
  </>
}
