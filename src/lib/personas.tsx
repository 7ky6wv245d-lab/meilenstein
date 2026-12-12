import type { Lang } from "../types";

export const PERSONAS = [
  { de: "Der Spree-Wanderer", en: "The Spree Wanderer", color: "#52b788" },
  { de: "Hüterin des Tiergartens", en: "Keeper of Tiergarten", color: "#95d5b2" },
  { de: "Falke vom Kreuzberg", en: "Falcon of Kreuzberg", color: "#d4a373" },
  { de: "Tempelhof-Läufer", en: "Tempelhof Runner", color: "#e9c46a" },
  { de: "Alchemistin von Neukölln", en: "Alchemist of Neukölln", color: "#b08968" },
  { de: "Kurier der Spree", en: "Courier of the Spree", color: "#74c69d" },
  { de: "Mauerläuferin", en: "Wall Trail Runner", color: "#c9ada7" },
  { de: "Kiez-Kartograph", en: "Kiez Cartographer", color: "#8fb8de" },
];

export const personaName = (i: number, lang: Lang) => PERSONAS[((i % 8) + 8) % 8][lang];

const EMBLEMS: string[] = [
  "M4 9c3-3 5 3 8 0s5 3 8 0M4 14c3-3 5 3 8 0s5 3 8 0M4 19c3-3 5 3 8 0s5 3 8 0",
  "M12 3l6 9h-3l5 7H4l5-7H6zM12 19v3",
  "M3 8c4 0 7 2 9 7 2-5 5-7 9-7-2 5-5 8-9 11C8 16 5 13 3 8z",
  "M14 5a2 2 0 110 4 2 2 0 010-4zM6 20l4-7 3 2 3-5M10 13l-2-3 5-2",
  "M9 3h6M10 3v6l-5 9a2 2 0 002 3h10a2 2 0 002-3l-5-9V3M8 15h8",
  "M3 6h18v12H3zM3 6l9 7 9-7",
  "M3 6h8v4H3zM13 6h8v4h-8zM3 14h5v4H3zM10 14h4v4h-4zM16 14h5v4h-5z",
  "M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z",
];

export function Avatar({ i, size = 40 }: { i: number; size?: number }) {
  const idx = ((i % 8) + 8) % 8;
  const p = PERSONAS[idx];
  return (
    <svg className="avatar" width={size} height={size} viewBox="0 0 40 40" role="img" aria-label={p.en}>
      <circle cx="20" cy="20" r="19" fill="#161b18" stroke={p.color} strokeWidth="1.5" />
      <circle cx="20" cy="20" r="15.5" fill="none" stroke={p.color} strokeOpacity=".25" />
      <g transform="translate(8 8)" fill="none" stroke={p.color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d={EMBLEMS[idx]} />
      </g>
    </svg>
  );
}
