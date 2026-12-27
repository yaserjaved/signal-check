import type { Verdict } from './core/engine'

const LINE = '#2b2219', FUR = '#d6a063', PALE = '#f5dfb8', DARK = '#5b3d28'

/** One lookout per alert. What it holds shows the verdict; `home` sends it down its burrow. */
export function Meerkat({ verdict, home, id }: { verdict: Verdict; home: boolean; id: string }) {
  const loud = verdict === 'off'
  return (
    <svg viewBox="0 0 120 176" className="block w-full overflow-visible" aria-hidden stroke={LINE} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
      <defs><clipPath id={id}><path d="M-30 -40H150V150Q60 172 -30 150Z" /></clipPath></defs>
      <ellipse cx="60" cy="150" rx="43" ry="13" fill="#3a2517" />
      <g clipPath={`url(#${id})`}>
        <g className={`rise ${home ? 'home' : ''} ${loud && !home ? 'loud' : ''}`}>
          <path d="M84 150C110 146 112 112 101 98" fill="none" stroke={LINE} strokeWidth="13" /><path d="M84 150C110 146 112 112 101 98" fill="none" stroke={FUR} strokeWidth="6.5" />
          <path d="M39 172C31 132 36 88 46 70H74C84 88 89 132 81 172Z" fill={FUR} />
          <path d="M48 172C42 138 45 104 52 88H68C75 104 78 138 72 172Z" fill={PALE} stroke="none" />
          <ellipse cx="33" cy="42" rx="7" ry="8.5" fill={DARK} /><ellipse cx="87" cy="42" rx="7" ry="8.5" fill={DARK} />
          <path d="M60 12C82 12 90 28 88 46C86 66 74 78 60 78C46 78 34 66 32 46C30 28 38 12 60 12Z" fill={FUR} />
          <path d="M60 46C72 46 78 54 76 62C74 71 67 76 60 76C53 76 46 71 44 62C42 54 48 46 60 46Z" fill={PALE} stroke="none" />
          <ellipse cx="46" cy="40" rx="10" ry="9" fill={DARK} stroke="none" transform="rotate(-18 46 40)" /><ellipse cx="74" cy="40" rx="10" ry="9" fill={DARK} stroke="none" transform="rotate(18 74 40)" />
          {verdict === 'early'
            ? <path d="M40 41q6 5 12 0M68 41q6 5 12 0" fill="none" stroke="#fff" strokeWidth="3" />
            : <><circle cx="47" cy="40" r={loud ? 6 : 5} fill="#fff" stroke="none" /><circle cx="73" cy="40" r={loud ? 6 : 5} fill="#fff" stroke="none" /><circle cx="48" cy="40" r="2.8" fill={LINE} stroke="none" /><circle cx="72" cy="40" r="2.8" fill={LINE} stroke="none" /></>}
          <path d="M54 52Q60 48 66 52Q65 58 60 59Q55 58 54 52Z" fill={LINE} stroke="none" />
          {loud ? <path d="M51 63Q60 60 69 63Q68 75 60 75Q52 75 51 63Z" fill="#b8392b" strokeWidth="3" /> : <path d="M53 65Q60 70 67 65" fill="none" strokeWidth="3" />}
          {verdict === 'run' && <g>
            <path d="M42 92C26 86 24 66 34 52M78 92C94 86 96 66 86 52" fill="none" strokeWidth="13" /><path d="M42 92C26 86 24 66 34 52M78 92C94 86 96 66 86 52" fill="none" stroke={FUR} strokeWidth="6.5" />
            <rect x="32" y="30" width="24" height="20" rx="8" fill="#2f6b43" /><rect x="64" y="30" width="24" height="20" rx="8" fill="#2f6b43" /><path d="M56 39H64" strokeWidth="6" /><ellipse cx="44" cy="40" rx="6.5" ry="6" fill="#cfe9f2" strokeWidth="2.5" /><ellipse cx="76" cy="40" rx="6.5" ry="6" fill="#cfe9f2" strokeWidth="2.5" />
          </g>}
          {verdict === 'person' && <g>
            <path d="M43 94C36 104 40 114 50 116M77 94C84 104 80 114 70 116" fill="none" strokeWidth="13" /><rect x="43" y="98" width="34" height="38" rx="4" fill="#4b83d6" /><rect x="48" y="105" width="24" height="26" rx="2" fill="#fff" strokeWidth="2.5" /><path d="M53 113H67M53 120H62" strokeWidth="2.5" /><path d="M43 94C36 104 40 114 50 116M77 94C84 104 80 114 70 116" fill="none" stroke={FUR} strokeWidth="6.5" />
          </g>}
          {verdict === 'early' && <g>
            <path d="M45 94C44 108 52 114 58 112M75 94C76 108 68 114 62 112" fill="none" strokeWidth="13" /><path d="M45 94C44 108 52 114 58 112M75 94C76 108 68 114 62 112" fill="none" stroke={FUR} strokeWidth="6.5" />
            <path d="M34 27C38 4 72 -4 100 16C90 16 86 20 86 28C70 20 50 20 34 27Z" fill="#8a7ad0" /><circle cx="101" cy="18" r="6.5" fill="#fff" />
          </g>}
          {loud && <g>
            <path d="M42 94C22 88 14 70 18 54M78 94C98 88 106 70 102 54" fill="none" strokeWidth="13" /><path d="M42 94C22 88 14 70 18 54M78 94C98 88 106 70 102 54" fill="none" stroke={FUR} strokeWidth="6.5" />
            <g className="shout" stroke="#fff" strokeWidth="9"><path d="M22 14L14 2M60 0V-14M98 14L106 2" /><path d="M22 14L14 2M60 0V-14M98 14L106 2" stroke="#d8402c" strokeWidth="5" /></g>
          </g>}
        </g>
      </g>
      <path d="M10 152C18 142 26 150 34 154C50 162 70 162 86 154C94 150 102 142 110 152C120 164 104 174 60 174C16 174 0 164 10 152Z" fill="#96643c" />
      <path d="M30 164h7M56 168h9M86 163h6" stroke="#6d4527" strokeWidth="3" />
      <path d="M8 172q-3-10-8-13M12 172q0-10 1-16M17 173q3-9 9-12M103 173q-2-9-7-12M108 172q1-10 0-15M112 171q4-8 9-10" fill="none" stroke="#4f7f37" strokeWidth="4" />
    </svg>
  )
}
