import { PERSONAS } from "../lib/personas";

/** Head accessory per persona, drawn around a head centred at (60,52) r=22. */
function Headgear({ i, c }: { i: number; c: string }) {
  const st = { fill: "none", stroke: c, strokeWidth: 2.4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (i % 8) {
    case 0: // reed hat with a wave
      return <g><path d="M30 46c6-18 54-18 60 0z" fill="#2a3a30" stroke={c} strokeWidth="2.4" /><path d="M38 40c4-3 7 3 11 0s7 3 11 0 7 3 11 0" {...st} /></g>;
    case 1: // leaf crown
      return <g {...st}><path d="M40 38c-6-6-4-14 2-16 2 6 1 11-2 16zM52 32c-4-7-1-15 5-16 1 7-1 12-5 16zM66 32c4-7 1-15-5-16-1 7 1 12 5 16zM80 38c6-6 4-14-2-16-2 6-1 11 2 16z" fill={c} fillOpacity=".35" /></g>;
    case 2: // falcon feathers
      return <g {...st}><path d="M38 44c-8-8-6-20 2-26 0 8 3 14 8 18zM82 44c8-8 6-20-2-26 0 8-3 14-8 18z" fill={c} fillOpacity=".35" /><path d="M54 32l6-10 6 10" /></g>;
    case 3: // headband
      return <g><path d="M38 44c14-6 30-6 44 0" {...st} strokeWidth={6} /><path d="M82 44l10 6M82 48l8 8" {...st} /></g>;
    case 4: // goggles
      return <g {...st}><path d="M38 48h44" /><circle cx="50" cy="48" r="8" fill="#0e1111" fillOpacity=".5" /><circle cx="70" cy="48" r="8" fill="#0e1111" fillOpacity=".5" /><path d="M42 36c10-6 26-6 36 0" /></g>;
    case 5: // courier cap
      return <g><path d="M36 46c0-14 12-22 24-22s24 8 24 22z" fill="#2a3a30" stroke={c} strokeWidth="2.4" /><path d="M84 46c10 0 14 2 18 6" {...st} /></g>;
    case 6: // brick bandana
      return <g><path d="M36 42c14-8 34-8 48 0l-6 10H42z" fill={c} fillOpacity=".3" stroke={c} strokeWidth="2.4" /><path d="M46 44h8M62 44h8M54 49h8M70 49h6" {...st} strokeWidth={1.6} /></g>;
    default: // beret + compass
      return <g><ellipse cx="62" cy="34" rx="26" ry="9" fill="#2a3a30" stroke={c} strokeWidth="2.4" /><path d="M62 18v8" {...st} /></g>;
  }
}

/** Level add-ons: evolve the figure as the member logs more. 0 Funke … 5 Legende. */
function Evolution({ level, c }: { level: number; c: string }) {
  const st = { fill: "none", stroke: c, strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <g>
      {level >= 5 && <g>{[0, 1, 2, 3].map((k) => <circle key={k} cx={60} cy={92} r={58 + k * 6} fill="none" stroke="#e9c46a" strokeOpacity={0.5 - k * 0.1} strokeWidth="1.2" strokeDasharray="2 7" />)}</g>}
      {level >= 4 && <path d="M44 22l8 8 8-14 8 14 8-8-3 14H47z" fill="#e9c46a" stroke="#b08968" strokeWidth="1.6" transform="translate(0 -14)" />}
      {level >= 3 && <path d="M40 80c-14 18-16 44-12 62h16M80 80c14 18 16 44 12 62H76" {...st} fill={c} fillOpacity=".18" />}
      {level >= 2 && <g transform="translate(88 108)"><circle r="9" {...st} fill="#0e1111" /><path d="M0-6l3 9-3-2-3 2z" fill={c} stroke="none" /></g>}
      {level >= 1 && <path d="M46 76c10 6 18 6 28 0l2 8c-10 6-22 6-32 0z" fill="#d4a373" fillOpacity=".85" />}
      {level === 0 && <path d="M60 14c-6 8-6 12 0 16 6-4 6-8 0-16z" fill="#e9c46a" stroke="#d4a373" strokeWidth="1.4" />}
    </g>
  );
}

export function Character({ i, level = 0, size = 160, head = false, title }: { i: number; level?: number; size?: number; head?: boolean; title?: string }) {
  const idx = ((i % 8) + 8) % 8;
  const p = PERSONAS[idx];
  const c = p.color;
  const vb = head ? "26 14 68 68" : "0 0 120 160";
  const w = size, h = head ? size : size * (160 / 120);
  return (
    <svg className="character" width={w} height={h} viewBox={vb} role="img" aria-label={title ?? p.en}>
      {!head && <ellipse cx="60" cy="150" rx="30" ry="5" fill="#000" fillOpacity=".4" />}
      {!head && <Evolution level={level} c={c} />}
      {!head && (
        <g>
          {/* legs + running pose */}
          <path d="M52 118l-8 26M68 118l10 22" stroke={c} strokeWidth="6" strokeLinecap="round" />
          <path d="M44 144h-8M78 140h8" stroke="#f1efe7" strokeWidth="5" strokeLinecap="round" />
          {/* torso */}
          <path d="M44 74c0-6 32-6 32 0l4 46H40z" fill={c} fillOpacity=".9" stroke="#0e1111" strokeWidth="2" />
          <path d="M44 84l-14 16M76 84l14-12" stroke={c} strokeWidth="6" strokeLinecap="round" />
          <path d="M60 80v30" stroke="#0e1111" strokeOpacity=".35" strokeWidth="2" />
        </g>
      )}
      {/* head */}
      <circle cx="60" cy="52" r="22" fill="#efe4cf" stroke="#0e1111" strokeWidth="2" />
      <circle cx="52" cy="54" r="2.3" fill="#0e1111" /><circle cx="68" cy="54" r="2.3" fill="#0e1111" />
      <path d="M53 62c4 4 10 4 14 0" fill="none" stroke="#0e1111" strokeWidth="2" strokeLinecap="round" />
      <circle cx="47" cy="60" r="3" fill={c} fillOpacity=".35" /><circle cx="73" cy="60" r="3" fill={c} fillOpacity=".35" />
      <Headgear i={idx} c={c} />
    </svg>
  );
}
