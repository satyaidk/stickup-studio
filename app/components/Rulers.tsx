import {useEditor} from '../editor'

export function Rulers() {
  const {scale,addGuide,paper}=useEditor()
  const step=[1,2,5,10,20,50,100,200].find(n=>n*scale>=36)??200
  const tick=step>=5?step/5:step/2
  return <>{(['x','y'] as const).map(axis=>{
    const horizontal=axis==='x'
    const length=horizontal?paper.width:paper.height
    return <svg key={axis} className={'mm-ruler ruler-'+axis}
      width={horizontal?length*scale:24} height={horizontal?24:length*scale}
      aria-hidden="true" onClick={event=>{
        const rect=event.currentTarget.getBoundingClientRect()
        const pos=horizontal?event.clientX-rect.left:event.clientY-rect.top
        addGuide(axis,Math.min(length,Math.max(0,Math.round(pos/scale))))
      }}>
      <title>Click to add a {horizontal?'vertical':'horizontal'} guide in mm</title>
      {Array.from({length:Math.floor(length/tick)+1},(_,n)=>{
        const mm=n*tick, p=mm*scale, major=mm%step===0
        return <g key={n} transform={horizontal?'translate('+p+' 0)':'translate(0 '+p+')'}>
          <line x1={horizontal?0:major?16:20} y1={horizontal?major?16:20:0}
            x2={horizontal?0:24} y2={horizontal?24:0} stroke="currentColor"/>
          {major && (length-mm)*scale>23 && <text x="2" y="12" transform={horizontal?undefined:'translate(16 0) rotate(90)'}>{mm}</text>}
        </g>
      })}
    </svg>
  })}</>
}
