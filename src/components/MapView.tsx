import { useState } from "react";
import type { Challenge } from "../types";
import { useApp } from "../ctx";
import { title } from "../lib/util";
import { BERLIN, DISTRICTS, project } from "../lib/berlin";

const COLORS: Record<string, string> = { run: "#d4a373", cleanup: "#52b788", steps: "#e9c46a" };
const LANDMARKS: { n: string; lat: number; lng: number }[] = [
  { n: "Fernsehturm", lat: 52.5208, lng: 13.4094 },
  { n: "Brandenburger Tor", lat: 52.5163, lng: 13.3777 },
  { n: "Tempelhofer Feld", lat: 52.4730, lng: 13.4010 },
  { n: "Olympiastadion", lat: 52.5147, lng: 13.2397 },
  { n: "Müggelsee", lat: 52.4350, lng: 13.6400 },
  { n: "Tegeler See", lat: 52.5870, lng: 13.2650 },
];

/** Artistic map of Berlin drawn from the real district borders. No external tiles, no tracking. */
export function MapView({ items, onPick, height = 540, single }: { items: Challenge[]; onPick?: (c: Challenge) => void; height?: number; single?: boolean }) {
  const { lang, t } = useApp();
  const [hover, setHover] = useState<string | null>(null);
  const [tip, setTip] = useState<number | null>(null);

  let vb = `0 0 ${BERLIN.w} ${BERLIN.h}`;
  if (single && items[0]) {
    const [x, y] = project(items[0].lat, items[0].lng);
    const w = 330, h = 230;
    const vx = Math.max(0, Math.min(BERLIN.w - w, x - w / 2)), vy = Math.max(0, Math.min(BERLIN.h - h, y - h / 2));
    vb = `${vx} ${vy} ${w} ${h}`;
  }
  const zoomed = !!single;
  const tipC = items.find((c) => c.id === tip);

  return (
    <div className="artmap" style={{ height }} role="group" aria-label={t("map.label")}>
      <svg viewBox={vb} preserveAspectRatio={zoomed ? "xMidYMid slice" : "xMidYMid meet"} role="img" aria-label="Berlin">
        <defs>
          <pattern id="am-lines" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
            <line x1="0" y1="0" x2="0" y2="7" stroke="#52b788" strokeOpacity=".16" strokeWidth="1" />
          </pattern>
          <radialGradient id="am-glow" cx="50%" cy="45%" r="70%">
            <stop offset="0" stopColor="#2d6a4f" stopOpacity=".35" />
            <stop offset="1" stopColor="#0e1111" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect x="-2000" y="-2000" width="5000" height="5000" fill="#0b0e0d" />
        
        <g strokeLinejoin="round">
          {DISTRICTS.map((d) => (
            <g key={d.name} onMouseEnter={() => setHover(d.name)} onMouseLeave={() => setHover(null)}>
              <path d={d.d} fill={hover === d.name ? "#1f2f27" : "#151c18"} stroke="#52b788" strokeOpacity={hover === d.name ? 0.95 : 0.55} strokeWidth={zoomed ? 1.4 : 1.6} fillRule="evenodd" />
              <path d={d.d} fill="url(#am-lines)" fillRule="evenodd" pointerEvents="none" />
            </g>
          ))}
        </g>
        {!zoomed && DISTRICTS.map((d) => (
          <text key={d.name + "t"} x={d.cx} y={d.cy} textAnchor="middle" className="am-district" opacity={hover === d.name || !hover ? 0.55 : 0.2}>{d.name.split("-")[0]}</text>
        ))}
        {LANDMARKS.map((l) => {
          const [x, y] = project(l.lat, l.lng);
          return (
            <g key={l.n} pointerEvents="none">
              <circle cx={x} cy={y} r={zoomed ? 2.4 : 3} fill="#a3b18a" fillOpacity=".7" />
              <text x={x + 6} y={y + 3} className="am-landmark">{l.n}</text>
            </g>
          );
        })}
        {items.map((c) => {
          const [x, y] = project(c.lat, c.lng);
          const col = COLORS[c.kind];
          const r = zoomed ? 9 : 11;
          return (
            <g key={c.id} transform={`translate(${x} ${y})`} className="am-pin" style={{ ["--c" as string]: col }}
              role={single ? undefined : "button"} tabIndex={single ? -1 : 0} aria-label={title(c, lang)}
              onMouseEnter={() => setTip(c.id)} onMouseLeave={() => setTip(null)} onFocus={() => setTip(c.id)} onBlur={() => setTip(null)}
              onClick={() => !single && onPick?.(c)}
              onKeyDown={(e) => { if (!single && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); onPick?.(c); } }}>
              <circle r={r * 2.2} fill={col} fillOpacity=".12" className="am-pulse" />
              <circle r={r} fill="#0e1111" stroke={col} strokeWidth="2.5" />
              <circle r={r * 0.4} fill={col} />
            </g>
          );
        })}
        {tipC && (() => {
          const [x, y] = project(tipC.lat, tipC.lng);
          const label = title(tipC, lang);
          const w = Math.min(260, label.length * 6.6 + 18);
          const tx = Math.max(w / 2 + 4, Math.min(BERLIN.w - w / 2 - 4, x));
          return (
            <g pointerEvents="none" transform={`translate(${tx} ${y - 26})`}>
              <rect x={-w / 2} y={-16} width={w} height={24} rx="6" fill="#0e1111" stroke={COLORS[tipC.kind]} />
              <text textAnchor="middle" y="0" className="am-tip">{label}</text>
            </g>
          );
        })()}
      </svg>
      {!single && <p className="am-legend small muted">{t("map.hint")}</p>}
    </div>
  );
}
