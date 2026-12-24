export default function Flower(){return <svg width="300" height="160" viewBox="-40 0 320 165" aria-hidden="true">
<g fill="#8060fd"><path d="M35 37q2 16 16 18-14 2-16 17-2-15-16-17 14-2 16-18M241 113q2 11 12 13-10 2-12 14-2-12-12-14 10-2 12-13"/></g>
<path fill="#ffa63c" d="M167 4q2 16 16 18-14 2-16 17-2-15-16-17 14-2 16-18"/>
<g strokeLinejoin="round" strokeLinecap="round" style={{filter:'drop-shadow(0 4px 3px #31264530)'}}>
  <g transform="translate(21 95) rotate(-20)">
    {['white','#282035'].map((stroke,i)=><path key={stroke} d="M0 37C-68 -4 -24 -45 0 -18C25 -45 67 -4 0 37Z" fill="#96cbff" stroke={stroke} strokeWidth={i?2.8:15}/>)}
    <path d="M-24 -4q-1 -10 8 -11" fill="none" stroke="white" strokeWidth="5"/>
  </g>
  <g transform="translate(207 70) rotate(15)">
    {['white','#282035'].map((stroke,i)=><path key={stroke} d="M0 -43L14 -15L44 -10L22 12L27 42L0 27L-27 42L-22 12L-44 -10L-14 -15Z" fill="#c5ee7c" stroke={stroke} strokeWidth={i?2.8:16}/>)}
    <path d="M-10 -1v5M10 -1v5M-5 11Q0 17 5 11" fill="none" stroke="#282035" strokeWidth="3.5"/>
  </g>
</g>
<g transform="translate(117 82) rotate(-12)" style={{filter:'drop-shadow(1px 5px 3px #37284830)'}}>
{[30,23,21].map((r,k)=><g key={r} fill={['white','#282035','#ff93bf'][k]}>{Array.from({length:8},(_,j)=><circle key={j} transform={'rotate('+45*j+')'} cy="-43" r={r}/>)}
<circle r="42"/></g>)}
<circle r="34" fill="#ffda52" stroke="#282035" strokeWidth="2.5"/>
<g fill="#282035"><ellipse cx="-10" cy="-6" rx="3" ry="7"/><ellipse cx="10" cy="-6" rx="3" ry="7"/></g>
<path d="M-16 6 Q0 28 16 6" fill="none" stroke="#282035" strokeWidth="3" strokeLinecap="round"/>
</g></svg>}
