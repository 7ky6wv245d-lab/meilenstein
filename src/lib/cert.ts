import type { Kind, Lang } from "../types";

export interface CertOpts {
  nickname: string;
  challengeTitle: string;
  kind: Kind;
  goalText: string;
  place: string;
  dateStr: string;
  serial: number;
  code: string;
  lat: number;
  lng: number;
  lang: Lang;
}

const ACCENT: Record<Kind, string> = { run: "#d4a373", cleanup: "#95d5b2", steps: "#e9c46a" };
export const CERT_W = 1600;
export const CERT_H = 1130;
const SERIF = '"Playfair Display Variable", Georgia, serif';
const SANS = '"Instrument Sans Variable", system-ui, sans-serif';

function seedFrom(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function mulberry(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function fit(ctx: CanvasRenderingContext2D, text: string, font: (px: number) => string, start: number, min: number, maxW: number): number {
  let px = start;
  ctx.font = font(px);
  while (px > min && ctx.measureText(text).width > maxW) {
    px -= 2;
    ctx.font = font(px);
  }
  return px;
}

function spaced(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, gap: number) {
  // centered text with manual letter spacing (works in every browser)
  const chars = [...text];
  const widths = chars.map((c) => ctx.measureText(c).width);
  const total = widths.reduce((a, b) => a + b, 0) + gap * (chars.length - 1);
  let cx = x - total / 2;
  const prev = ctx.textAlign;
  ctx.textAlign = "left";
  chars.forEach((c, i) => {
    ctx.fillText(c, cx, y);
    cx += widths[i] + gap;
  });
  ctx.textAlign = prev;
}

export async function drawCertificate(canvas: HTMLCanvasElement, o: CertOpts): Promise<void> {
  try {
    await Promise.all([
      document.fonts.load(`600 80px ${SERIF}`),
      document.fonts.load(`italic 400 30px ${SERIF}`),
      document.fonts.load(`500 28px ${SANS}`),
    ]);
  } catch {
    /* draw with fallback fonts */
  }
  canvas.width = CERT_W;
  canvas.height = CERT_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const W = CERT_W;
  const H = CERT_H;
  const A = ACCENT[o.kind];
  const rnd = mulberry(seedFrom(o.code));
  const de = o.lang === "de";

  // background
  ctx.fillStyle = "#0e1111";
  ctx.fillRect(0, 0, W, H);
  const g = ctx.createRadialGradient(W / 2, H * 0.45, 100, W / 2, H * 0.45, W * 0.7);
  g.addColorStop(0, "#1b2420");
  g.addColorStop(1, "#0b0e0d");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // generative contour lines, unique per certificate code
  ctx.lineWidth = 1.4;
  const waves = Array.from({ length: 4 }, () => ({ f: 0.002 + rnd() * 0.004, a: 40 + rnd() * 90, p: rnd() * 6.28 }));
  for (let k = 0; k < 34; k++) {
    ctx.beginPath();
    ctx.strokeStyle = A;
    ctx.globalAlpha = 0.05 + (k % 5 === 0 ? 0.06 : 0);
    const base = 60 + k * 32;
    for (let x = 0; x <= W; x += 8) {
      let y = base;
      waves.forEach((w, i) => (y += Math.sin(x * w.f + w.p + k * 0.12 * (i + 1)) * w.a * (0.4 + i * 0.2)));
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // frame
  ctx.strokeStyle = A;
  ctx.lineWidth = 4;
  ctx.strokeRect(40, 40, W - 80, H - 80);
  ctx.lineWidth = 1.2;
  ctx.strokeRect(62, 62, W - 124, H - 124);
  for (const [cx, cy, sx, sy] of [[62, 62, 1, 1], [W - 62, 62, -1, 1], [62, H - 62, 1, -1], [W - 62, H - 62, -1, -1]] as const) {
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, Math.PI / 2);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sx, sy);
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI / 2);
    ctx.arc(0, 0, 22, Math.PI / 2, 0, true);
    ctx.closePath();
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = A;
    ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;

  // text
  ctx.textAlign = "center";
  ctx.fillStyle = A;
  ctx.font = `500 26px ${SANS}`;
  spaced(ctx, "MEILENSTEIN  ·  BERLIN", W / 2, 150, 8);

  ctx.fillStyle = "#f3f4f1";
  ctx.font = `600 100px ${SERIF}`;
  spaced(ctx, de ? "URKUNDE" : "CERTIFICATE", W / 2, 270, 14);

  ctx.fillStyle = "#a3b18a";
  ctx.font = `italic 400 30px ${SERIF}`;
  ctx.fillText(de ? "Bewegung & Fürsorge als Kunstform" : "Movement & Care as an Art Form", W / 2, 322);

  ctx.fillStyle = "#a3b18a";
  ctx.font = `500 28px ${SANS}`;
  ctx.fillText(de ? "verliehen an" : "awarded to", W / 2, 410);

  ctx.fillStyle = "#f3f4f1";
  fit(ctx, o.nickname, (px) => `600 ${px}px ${SERIF}`, 124, 48, W - 320);
  ctx.fillText(o.nickname, W / 2, 530);

  ctx.fillStyle = "#a3b18a";
  ctx.font = `500 28px ${SANS}`;
  ctx.fillText(de ? "für den erfolgreichen Abschluss der Challenge" : "for successfully completing the challenge", W / 2, 604);

  ctx.fillStyle = A;
  fit(ctx, o.challengeTitle, (px) => `600 ${px}px ${SERIF}`, 64, 30, W - 300);
  ctx.fillText(o.challengeTitle, W / 2, 684);

  ctx.fillStyle = "#cfd8c4";
  ctx.font = `500 27px ${SANS}`;
  ctx.fillText(`${o.goalText}  ·  ${o.place}`, W / 2, 736);

  // seal (guilloche rosette)
  const sx = W / 2;
  const sy = 905;
  const R = 92;
  ctx.save();
  ctx.translate(sx, sy);
  const k1 = 5 + Math.floor(rnd() * 6);
  for (let layer = 0; layer < 5; layer++) {
    ctx.beginPath();
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = A;
    ctx.globalAlpha = 0.9 - layer * 0.12;
    const ph = layer * 0.6 + rnd();
    for (let t = 0; t <= Math.PI * 2 + 0.02; t += 0.02) {
      const r = R * (0.62 + layer * 0.07) * (1 + 0.1 * Math.sin(k1 * t + ph) + 0.05 * Math.sin((k1 + 3) * t));
      const x = Math.cos(t) * r;
      const y = Math.sin(t) * r;
      if (t === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.arc(0, 0, R + 10, 0, Math.PI * 2);
  ctx.lineWidth = 3;
  ctx.strokeStyle = A;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, R + 18, 0, Math.PI * 2);
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = A;
  ctx.font = `600 64px ${SERIF}`;
  ctx.textBaseline = "middle";
  ctx.fillText("M", 0, 4);
  ctx.textBaseline = "alphabetic";
  ctx.restore();

  // left and right columns
  ctx.fillStyle = "#a3b18a";
  ctx.font = `500 22px ${SANS}`;
  ctx.textAlign = "left";
  ctx.fillText(de ? "DATUM" : "DATE", 150, 880);
  ctx.fillStyle = "#f3f4f1";
  ctx.font = `600 36px ${SERIF}`;
  ctx.fillText(o.dateStr, 150, 926);

  ctx.textAlign = "right";
  ctx.fillStyle = "#a3b18a";
  ctx.font = `500 22px ${SANS}`;
  ctx.fillText(de ? "NUMMER  ·  PRÜFCODE" : "NUMBER  ·  VERIFY CODE", W - 150, 880);
  ctx.fillStyle = "#f3f4f1";
  ctx.font = `600 36px ${SERIF}`;
  ctx.fillText(`Nº ${String(o.serial).padStart(4, "0")}  ·  ${o.code}`, W - 150, 926);

  ctx.textAlign = "center";
  ctx.fillStyle = "#7d8c74";
  ctx.font = `500 22px ${SANS}`;
  ctx.fillText(`${o.lat.toFixed(4)} N, ${o.lng.toFixed(4)} E  ·  Berlin`, W / 2, H - 120);
}

export function canvasToBlob(c: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error("encode_failed"))), "image/png"));
}
