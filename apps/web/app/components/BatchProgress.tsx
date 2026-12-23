import './batch.css'

export type Progress = {completed:number, total:number}

function StudioGirl() {
  return <svg className="studio-girl" viewBox="0 0 240 170" aria-hidden="true">
    <defs>
      <linearGradient id="hair" x2="0" y2="1">
        <stop stopColor="#6f537d"/><stop offset="1" stopColor="#342447"/>
      </linearGradient>
      <path id="spark" d="M0 -12 Q1 -2 10 0 Q1 2 0 12 Q-1 2 -10 0 Q-1 -2 0 -12" />
    </defs>
    <ellipse cx="115" cy="158" rx="58" ry="6" fill="#dfd5ff"/>
    <g className="float-girl" stroke="#39274e" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round">
      <g fill="url(#hair)">
        <path d="M72 58Q32 39 38 93Q40 120 22 126Q64 151 80 97Z"/>
        <path d="M147 58Q189 39 183 93Q181 120 199 126Q157 151 141 97Z"/>
        <path d="M58 99Q38 22 105 21Q167 17 165 94Q165 139 126 130H88Q57 131 58 99Z"/>
      </g>
      <path d="M88 117Q65 119 59 144L76 151L82 140L80 155H143L139 137L154 146L164 124L135 114Z" fill="#9673fc"/>
      <path d="M86 117L108 142L135 116" fill="#fff"/>
      <path d="M93 132Q91 119 109 130Q127 117 125 132Q126 144 109 135Q91 146 93 132Z" fill="#ff86ae"/>
      <ellipse cx="70" cy="148" rx="11" ry="8" fill="#ffddcd"/>
      <g className="wand">
        <path d="M157 139L197 69" strokeWidth="8"/><path d="M157 139L197 69" stroke="#ffbcd2" strokeWidth="4"/>
        <path d="M198 40L204 56L222 59L209 72L211 89L195 81L179 88L182 70L170 56L188 55Z" fill="#ffda54"/>
        <path d="M189 62L195 61L198 55" stroke="white" strokeWidth="4" fill="none"/>
        <circle cx="160" cy="128" r="10" fill="#ffddcd"/>
      </g>
      <g className="girl-head">
        <ellipse cx="110" cy="81" rx="48" ry="41" fill="#ffe0d0"/>
        <path d="M58 91Q44 27 104 22Q162 17 163 90Q138 82 126 51Q123 66 130 74Q104 66 96 47Q93 67 58 91Z" fill="url(#hair)"/>
        <path d="M104 23Q90 1 76 15Q99 8 104 23" fill="#604369"/>
        <path d="M71 47Q78 36 89 35M132 37L139 42" stroke="#ae8fc0" strokeWidth="5"/>
        <path d="M58 55Q32 26 54 29L68 39Q90 23 83 43L69 56Z" fill="#ff8db7"/>
        <circle cx="66" cy="45" r="6" fill="#ffe365"/>
        <g stroke="none" fill="#ff9da6"><ellipse cx="79" cy="100" rx="9" ry="4"/><ellipse cx="141" cy="100" rx="9" ry="4"/></g>
        <g className="blink">
          {[88,132].map(x=><g key={x} transform={'translate('+x+' 88)'}>
            <ellipse rx="8" ry="12" fill="#342349"/>
            <path d="M-5 5Q0 10 5 5" stroke="#ae89ff" strokeWidth="3"/>
            <circle cx="-2" cy="-5" r="3.5" fill="white" stroke="none"/>
          </g>)}
        </g>
        <path d="M104 102Q110 104 116 102Q111 116 104 102Z" fill="#ff82a8"/>
      </g>
    </g>
    <g fill="#ffc53a"><use href="#spark" x="27" y="47"/><use href="#spark" x="179" y="25"/><use href="#spark" x="215" y="110"/></g>
  </svg>
}

export function BatchProgress({label,progress}:{label:string,progress:Progress}) {
  const percent=Math.round(progress.completed*100/progress.total)
  return <div className="shade batch-overlay">
    <div className="batch-card" role="status" aria-live="polite">
      <StudioGirl/>
      <h3>{percent===100?'All set!':label}</h3>
      <div className="batch-count"><span>{progress.completed} of {progress.total} stickers</span><b>{percent}%</b></div>
      <div className="batch-track" role="progressbar" aria-label={label} aria-valuenow={percent}>
        <div style={{width:percent+'%'}}/>
      </div>
    </div>
  </div>
}
