import { useMemo, useId } from "react";
import type { Kind } from "../types";

const COLORS: Record<Kind, [string, string]> = {
  run: ["#d4a373", "#8a5a2b"],
  cleanup: ["#52b788", "#1b4332"],
  steps: ["#e9c46a", "#7a5c1a"],
};

function rng(seed: number) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Generative contour-line artwork, unique per seed, coloured by challenge kind. */
export function ContourArt({ seed, kind, className, rings = 14 }: { seed: number; kind: Kind; className?: string; rings?: number }) {
  const gid = useId().replace(/:/g, "");
  const paths = useMemo(() => {
    const r = rng(seed * 9973 + 17);
    const cx = 120 + r() * 160, cy = 40 + r() * 80;
    const f = [2 + Math.floor(r() * 3), 3 + Math.floor(r() * 3), 5 + Math.floor(r() * 3)];
    const ph = [r() * 6.28, r() * 6.28, r() * 6.28];
    const amp = [0.12 + r() * 0.1, 0.07 + r() * 0.06, 0.03 + r() * 0.03];
    const out: string[] = [];
    for (let i = 1; i <= rings; i++) {
      const base = i * 15;
      let d = "";
      for (let s = 0; s <= 72; s++) {
        const th = (s / 72) * Math.PI * 2;
        const wob = 1 + amp[0] * Math.sin(f[0] * th + ph[0]) + amp[1] * Math.sin(f[1] * th + ph[1] + i * 0.12) + amp[2] * Math.sin(f[2] * th + ph[2]);
        const x = cx + Math.cos(th) * base * wob * 1.5;
        const y = cy + Math.sin(th) * base * wob * 0.75;
        d += (s === 0 ? "M" : "L") + x.toFixed(1) + " " + y.toFixed(1);
      }
      out.push(d + "Z");
    }
    return out;
  }, [seed, rings]);
  const [c1, c2] = COLORS[kind];
  return (
    <svg className={className} viewBox="0 0 400 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={c2} stopOpacity=".55" />
          <stop offset="1" stopColor="#0e1111" stopOpacity="1" />
        </linearGradient>
      </defs>
      <rect width="400" height="160" fill={`url(#${gid})`} />
      {paths.map((d, i) => (
        <path key={i} d={d} fill="none" stroke={c1} strokeOpacity={0.12 + (i / paths.length) * 0.5} strokeWidth={i % 5 === 0 ? 1.4 : 0.8} />
      ))}
    </svg>
  );
}

export function KindGlyph({ kind, size = 28 }: { kind: Kind; size?: number }) {
  const d =
    kind === "run"
      ? "M14 4.5a2 2 0 110 4 2 2 0 010-4zM6 21l4.2-7.5 3.3 2.6 3-5.4M10.2 13.5L8 10.2l5-2"
      : kind === "cleanup"
        ? "M5 7h14l-1.5 13h-11zM9 7V4h6v3M10 11v6M14 11v6"
        : "M7 20c-1.5-3 0-6 2-7s1.5-4 0-6M15 20c1.5-3 0-6-2-7s-1.5-4 0-6";
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

/** Stylised Berlin skyline: Fernsehturm, Brandenburger Tor, Oberbaumbrücke towers, roofs. */
export function Skyline({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 1200 220" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="sk" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2d6a4f" stopOpacity=".55" />
          <stop offset="1" stopColor="#0e1111" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g fill="url(#sk)" stroke="#52b788" strokeOpacity=".55" strokeWidth="1.2">
        <path d="M0 220V170h40v-20h30v20h30v-35h25v35h40v-25h35v25h30V160h25v60z" />
        <path d="M260 220v-60h18v-18h14v18h18v-30h30v30h24v60z" />
        <g>
          <path d="M470 220V150h200v70" />
          <rect x="478" y="120" width="184" height="18" />
          <path d="M486 138v82M514 138v82M542 138v82M570 138v82M598 138v82M626 138v82M654 138v82" />
          <path d="M556 120v-22l14-14 14 14v22" />
        </g>
        <path d="M700 220v-50h26v-30h22v30h30v-45h28v45h26v50z" />
        <path d="M850 220v-80h6V70h-5l-4-18h18l-4 18h-5v70h6v80z" transform="translate(30 0)" />
        <circle cx="893" cy="108" r="22" />
        <path d="M893 86V30M890 30h6l-3-20z" strokeWidth="1.6" />
        <path d="M960 220v-45h30v-25h26v25h34v-40h24v40h30v45z" />
        <path d="M1080 220v-60h24v-24h28v24h30v-40h38v100z" />
      </g>
      <g fill="#d4a373" fillOpacity=".9">
        <circle cx="893" cy="108" r="2.6" />
        <circle cx="156" cy="26" r="1.5" /><circle cx="340" cy="44" r="1.2" /><circle cx="560" cy="18" r="1.6" />
        <circle cx="760" cy="36" r="1.2" /><circle cx="1010" cy="22" r="1.5" /><circle cx="1140" cy="50" r="1.2" />
      </g>
    </svg>
  );
}

export const ART: Record<Kind, string> = { run: "/art/gate.jpg", cleanup: "/art/spree.jpg", steps: "/art/victoria.jpg" };

/** Engraved Berlin artwork per challenge type; the crop varies per challenge so cards don't repeat. */
export function ArtImg({ kind, seed = 0, className }: { kind: Kind; seed?: number; className?: string }) {
  const pos = ["50% 30%", "50% 60%", "50% 45%", "50% 15%", "50% 75%"][Math.abs(seed) % 5];
  return <img className={className} src={ART[kind]} alt="" loading="lazy" decoding="async" width="1000" height="1327" style={{ objectPosition: pos }} />;
}
