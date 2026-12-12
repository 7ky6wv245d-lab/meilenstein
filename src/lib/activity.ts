export interface ParsedActivity {
  km: number;
  day: string; // Berlin calendar day, YYYY-MM-DD
  startIso: string;
  fingerprint: string;
  name: string;
  skippedJumps: number;
}

const R = 6371000;
const rad = (d: number) => (d * Math.PI) / 180;
function hav(a: [number, number], b: [number, number]): number {
  const dLat = rad(b[0] - a[0]), dLon = rad(b[1] - a[1]);
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}
const berlinDay = (iso: string) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin" }).format(new Date(iso));

function finish(km: number, startIso: string, name: string, jumps: number): ParsedActivity {
  if (!startIso || Number.isNaN(Date.parse(startIso))) throw new Error("file_no_time");
  if (!(km >= 0.1)) throw new Error("file_empty");
  const startMin = new Date(startIso).toISOString().slice(0, 16);
  const km2 = Math.round(km * 100) / 100;
  return { km: km2, day: berlinDay(startIso), startIso, fingerprint: `${startMin}|${km2.toFixed(2)}`, name: name || "", skippedJumps: jumps };
}

function parseGpx(doc: Document): ParsedActivity {
  const trk = doc.getElementsByTagName("trk")[0];
  const name = trk?.getElementsByTagName("name")[0]?.textContent?.trim() ?? "";
  const pts = Array.from(doc.getElementsByTagName("trkpt"));
  if (pts.length < 2) throw new Error("file_empty");
  let dist = 0, jumps = 0, start = "";
  let prev: { p: [number, number]; t: number } | null = null;
  for (const el of pts) {
    const lat = Number(el.getAttribute("lat")), lon = Number(el.getAttribute("lon"));
    const ts = el.getElementsByTagName("time")[0]?.textContent?.trim() ?? "";
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || !ts) continue;
    const t = Date.parse(ts);
    if (Number.isNaN(t)) continue;
    if (!start) start = ts;
    const cur: [number, number] = [lat, lon];
    if (prev) {
      const d = hav(prev.p, cur), dt = (t - prev.t) / 1000;
      if (dt > 0 && d / dt > 12.5) { jumps++; continue; } // faster than 45 km/h: GPS glitch, not running
      if (dt <= 0) continue;
      dist += d;
    }
    prev = { p: cur, t };
  }
  return finish(dist / 1000, start, name, jumps);
}

function parseTcx(doc: Document): ParsedActivity {
  const act = doc.getElementsByTagName("Activity")[0];
  if (!act) throw new Error("file_empty");
  const sport = act.getAttribute("Sport") ?? "";
  if (sport && !/run/i.test(sport)) throw new Error("file_not_run");
  const start = act.getElementsByTagName("Id")[0]?.textContent?.trim() ?? "";
  let m = 0;
  Array.from(act.getElementsByTagName("Lap")).forEach((lap) => {
    m += Number(lap.getElementsByTagName("DistanceMeters")[0]?.textContent ?? 0) || 0;
  });
  return finish(m / 1000, start, "", 0);
}

/** Reads a GPX or TCX file in the browser. Nothing is uploaded: only the distance and date are sent when the member confirms. */
export async function parseActivityFile(file: File): Promise<ParsedActivity> {
  if (file.size > 8 * 1024 * 1024) throw new Error("file_big");
  const text = await file.text();
  const doc = new DOMParser().parseFromString(text, "application/xml");
  if (doc.getElementsByTagName("parsererror").length) throw new Error("file_bad");
  const root = doc.documentElement.localName.toLowerCase();
  if (root === "gpx") return parseGpx(doc);
  if (root === "trainingcenterdatabase") return parseTcx(doc);
  throw new Error("file_bad");
}
