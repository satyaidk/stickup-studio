export default function Flower(){return <svg width="225" height="158" viewBox="0 0 240 165" aria-hidden="true">
<g fill="#8060fd"><path d="M35 37q2 16 16 18-14 2-16 17-2-15-16-17 14-2 16-18M202 94q2 11 12 13-10 2-12 14-2-12-12-14 10-2 12-13"/></g>
<path fill="#ffa63c" d="M204 16q2 16 16 18-14 2-16 17-2-15-16-17 14-2 16-18"/>
<g transform="translate(117 82) rotate(-12)" style={{filter:'drop-shadow(1px 5px 3px #37284830)'}}>
{[30,23,21].map((r,k)=><g key={r} fill={['white','#282035','#ff93bf'][k]}>{Array.from({length:8},(_,j)=><circle key={j} transform={'rotate('+45*j+')'} cy="-43" r={r}/>)}
<circle r="42"/></g>)}
<circle r="34" fill="#ffda52" stroke="#282035" strokeWidth="2.5"/>
<g fill="#282035"><ellipse cx="-10" cy="-6" rx="3" ry="7"/><ellipse cx="10" cy="-6" rx="3" ry="7"/></g>
<path d="M-16 6 Q0 28 16 6" fill="none" stroke="#282035" strokeWidth="3" strokeLinecap="round"/>
</g></svg>}
