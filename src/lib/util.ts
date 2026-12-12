import type { Challenge, Kind, Lang } from "../types";

export const berlinToday = (): string =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin" }).format(new Date());

export function addDays(iso: string, n: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}

/** DD.MM.YYYY from a date or timestamp string */
export function fmtDate(iso: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    const [y, m, d] = iso.split("-");
    return `${d}.${m}.${y}`;
  }
  const s = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin" }).format(new Date(iso));
  const [y, m, d] = s.split("-");
  return `${d}.${m}.${y}`;
}

export const locale = (lang: Lang) => (lang === "de" ? "de-DE" : "en-GB");

export function fmtNum(n: number, lang: Lang, digits = 0): string {
  return new Intl.NumberFormat(locale(lang), {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  }).format(n);
}

export const unitOf = (kind: Kind, lang: Lang): string =>
  kind === "steps" ? (lang === "de" ? "Schritte" : "steps") : kind === "run" ? "km" : "kg";

export function fmtAmount(kind: Kind, n: number, lang: Lang): string {
  return `${fmtNum(n, lang, kind === "steps" ? 0 : 1)} ${unitOf(kind, lang)}`;
}

export type Phase = "upcoming" | "active" | "done";
export function phaseOf(c: Pick<Challenge, "startsOn" | "endsOn">): Phase {
  const t = berlinToday();
  if (t < c.startsOn) return "upcoming";
  if (t > c.endsOn) return "done";
  return "active";
}

export function timeAgo(iso: string, lang: Lang): string {
  const diff = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  const rtf = new Intl.RelativeTimeFormat(locale(lang), { numeric: "auto" });
  if (diff < 3600) return rtf.format(-Math.max(1, Math.round(diff / 60)), "minute");
  if (diff < 86400) return rtf.format(-Math.round(diff / 3600), "hour");
  if (diff < 86400 * 14) return rtf.format(-Math.round(diff / 86400), "day");
  return fmtDate(iso);
}

export const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));

export const title = (c: Challenge, lang: Lang) => (lang === "de" ? c.titleDe : c.titleEn);
export const desc = (c: Challenge, lang: Lang) => (lang === "de" ? c.descDe : c.descEn);

export const QUICK: Record<Kind, number[]> = {
  steps: [1000, 2500, 5000],
  run: [1, 2.5, 5],
  cleanup: [0.5, 1, 2],
};

export const CAP: Record<Kind, number> = { steps: 60000, run: 100, cleanup: 200 };

/* Character levels, derived from what a member has really logged. */
export const LEVELS = [
  { min: 0, de: "Funke", en: "Spark" },
  { min: 40, de: "Wanderer", en: "Wanderer" },
  { min: 150, de: "Pfadfinder", en: "Pathfinder" },
  { min: 400, de: "Hüter", en: "Keeper" },
  { min: 900, de: "Meister", en: "Master" },
  { min: 2000, de: "Legende", en: "Legend" },
];

export function points(km: number, steps: number, kg: number): number {
  return km * 10 + steps / 500 + kg * 40;
}

export function levelOf(pts: number) {
  let idx = 0;
  LEVELS.forEach((l, i) => {
    if (pts >= l.min) idx = i;
  });
  const next = LEVELS[idx + 1];
  const cur = LEVELS[idx];
  const pct = next ? clamp((pts - cur.min) / (next.min - cur.min), 0, 1) : 1;
  return { idx, cur, next, pct };
}

export function errCode(e: unknown): string {
  const m = e instanceof Error ? e.message : String(e);
  const known = [
    "not_signed_in", "not_joined", "outside_dates", "invalid_amount", "goal_not_reached", "challenge_not_found",
    "rate_limited", "too_many_proposals", "proposal_not_open", "forbidden", "member_not_found", "post_not_found",
    "duplicate_activity", "file_no_time", "file_empty", "file_not_run", "file_big", "file_bad",
  ];
  return known.find((k) => m.includes(k)) ?? m;
}
