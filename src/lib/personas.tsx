import { Character } from "../components/Character";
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

export const LORE: { de: string; en: string }[] = [
  { de: "Folgt der Spree von Quelle zu Mündung und lässt kein Ufer liegen.", en: "Follows the Spree end to end and leaves no bank untouched." },
  { de: "Kennt jeden Weg im Tiergarten und jeden Papierkorb darin.", en: "Knows every path in Tiergarten and every bin along it." },
  { de: "Läuft hoch über dem Kiez und sieht, wo Müll liegt, bevor er fällt.", en: "Runs high above the Kiez and spots litter before it lands." },
  { de: "Sonnenuntergänge auf der Rollbahn, zehn Kilometer am Stück.", en: "Sunsets on the runway, ten kilometres in one go." },
  { de: "Verwandelt Kilometer in Energie und Müll in Gold.", en: "Turns kilometres into energy and litter into gold." },
  { de: "Schnell, leicht, immer mit Beutel unterwegs.", en: "Fast, light, always carrying a bag." },
  { de: "Folgt dem alten Mauerverlauf und erinnert mit jedem Schritt.", en: "Traces the old Wall line and remembers with every step." },
  { de: "Zeichnet die Stadt Straße für Straße in seine Karte.", en: "Draws the city into a map, street by street." },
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
    <span className="avatar-wrap" style={{ width: size, height: size, borderColor: p.color }}>
      <Character i={idx} head size={size} title={p.en} />
    </span>
  );
}
