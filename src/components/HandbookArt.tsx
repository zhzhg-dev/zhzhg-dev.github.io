// Small die-cut prints for the two chapter dividers. All paths are decorative.
export function HandbookArt({ subject }: { subject: "controller" | "books" }) {
  return <svg className="handbook-print" width="264" height="176" viewBox="0 0 264 176" aria-hidden="true"
    stroke="#314331" strokeLinejoin="round" strokeLinecap="round" strokeWidth="3.2" fill="none">
    {subject === "controller" ? <g transform="rotate(-9 132 91)">
      <path d="M132 66C136 11 77 45 87 19S145 8 166 14" strokeWidth="5" />
      <path d="M179 12h17m-9-7v15M26 88H9m16-12L9 70m20 31-16 5" stroke="#db7928" strokeWidth="4"/>
      <path d="M230 46q3 14 14 14-12 2-14 15-3-15-14-15 11-1 14-14Z" fill="#ffc366" />
      <path d="M74 47q0-9 12-9h14q8 0 8 9m49 0q0-9 8-9h14q11 0 11 10" fill="#829373" />
      <path d="M54 76q-11 23-14 57c-4 45 25 44 58-6h69c30 50 65 51 57 6l-14-57Z" fill="#a87549"/>
      <path d="M57 64c11-25 38-19 73-18 42 1 68-8 79 20 33 90 8 124-40 49H96c-50 76-78 45-39-51Z" fill="#ffdc99" />
      <path d="M57 64c11-25 38-19 73-18 42 1 68-8 79 20 2 6 4 12 6 20-10 36-34 20-71 21l-50 1q-42 9-44-24Z" fill="#ffecc5" stroke="none"/>
      <path d="M50 84q4-22 15-29c13-12 35-8 65-9 42 1 68-8 79 20" />
      <circle cx="87" cy="79" r="26" fill="#eeb873" stroke="none" />
      <path d="M81 61h12v12h12v12H93v12H81V85H69V73h12Z" fill="#475944" />
      <path d="M80 77h-6m12-10v4" stroke="#afbc9b" strokeWidth="2" />
      <circle cx="188" cy="70" r="10" fill="#f5802a" /><circle cx="167" cy="89" r="10" fill="#85b9bc" />
      <path d="m183 68 3-3m-24 22 3-3M62 73q6-17 17-18" stroke="#fffbed" />
      <path d="M126 89h4m6 0h4" strokeWidth="5" />
      <path d="M49 128q-1 16 6 15m156-21q2 13-2 15" stroke="#fff4ca" strokeWidth="4" />
    </g> : <g transform="rotate(5 132 90)">
      <path d="M31 47q2 13 14 14-12 3-14 15-2-12-14-15 12-1 14-14Z" fill="#ffc366" />
      <path d="M64 123h150v32H64q-17 0-17-16t17-16" fill="#fff2d7" />
      <path d="M210 123H65c-23 0-23 32 0 32h145" stroke="#314331" strokeWidth="14"/>
      <path d="M210 123H65c-23 0-23 32 0 32h145" stroke="#85b9bc" strokeWidth="8"/>
      <path d="M70 134h99m-67 8h106" stroke="#d6b790" strokeWidth="2" />
      <path d="M181 135v32l9-8 9 8v-32Z" fill="#ed8531"/>
      <path d="M65 83h145q17 0 17 16t-17 18H65Z" fill="#ffefd0"/>
      <path d="M65 83h145c24 0 24 34 0 34H65" stroke="#314331" strokeWidth="14"/>
      <path d="M65 83h145c24 0 24 34 0 34H65" stroke="#f59848" strokeWidth="8"/>
      <path d="M68 96h109M99 105h111" stroke="#d6b790" strokeWidth="2" />
      <g transform="rotate(-12 185 82)">
        <path d="M43 40h159q13 0 13 15v8q0 13-13 13H43q-12 0-12-12V51q0-11 12-11Z" fill="#97a974"/>
        <path d="M45 40v36m8-36v36m140-36v36m9-36v36" stroke="#384930" strokeWidth="2" />
        <path d="M84 58h69" stroke="#ffeece" strokeWidth="5"/>
        <path d="M46 36l116-14 25 5-23 7Z" fill="#ffbc50"/>
        <path d="M46 36q-8-5-1-12l19-2 1 13Z" fill="#e9826c" />
      </g>
      <path d="M233 55l11-12m-20 6 3-14m13 29 13-5" stroke="#de782d" strokeWidth="4"/>
    </g>}
  </svg>;
}
