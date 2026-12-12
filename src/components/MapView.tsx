import { useEffect, useRef } from "react";
import L from "leaflet";
import type { Challenge } from "../types";
import { useApp } from "../ctx";
import { title } from "../lib/util";

const COLORS: Record<string, string> = { run: "#d4a373", cleanup: "#52b788", steps: "#e9c46a" };

export function MapView({ items, onPick, height = 420, single }: { items: Challenge[]; onPick?: (c: Challenge) => void; height?: number; single?: boolean }) {
  const { lang } = useApp();
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const pick = useRef(onPick);
  pick.current = onPick;

  useEffect(() => {
    if (!el.current || map.current) return;
    const m = L.map(el.current, { scrollWheelZoom: false, zoomControl: true, attributionControl: true }).setView([52.5163, 13.4], 11);
    L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
      maxZoom: 18,
      subdomains: "abcd",
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
    }).addTo(m);
    layer.current = L.layerGroup().addTo(m);
    map.current = m;
    return () => { m.remove(); map.current = null; layer.current = null; };
  }, []);

  useEffect(() => {
    const m = map.current, g = layer.current;
    if (!m || !g) return;
    g.clearLayers();
    const pts: L.LatLngExpression[] = [];
    items.forEach((c) => {
      const col = COLORS[c.kind];
      const icon = L.divIcon({
        className: "glow-pin",
        html: `<span style="--c:${col}"></span>`,
        iconSize: [26, 26],
        iconAnchor: [13, 13],
      });
      const mk = L.marker([c.lat, c.lng], { icon, title: title(c, lang), keyboard: true }).addTo(g);
      if (!single) {
        const div = document.createElement("div");
        div.textContent = title(c, lang);
        mk.bindPopup(div);
        mk.on("click", () => pick.current?.(c));
      }
      pts.push([c.lat, c.lng]);
    });
    if (single && pts.length === 1) m.setView(pts[0], 13, { animate: false });
    else if (pts.length > 1) m.fitBounds(L.latLngBounds(pts), { padding: [40, 40], maxZoom: 13, animate: false });
    const timer = setTimeout(() => { if (map.current === m) m.invalidateSize(); }, 50);
    return () => clearTimeout(timer);
  }, [items, lang, single]);

  return <div ref={el} className="map" style={{ height }} role="region" aria-label="Map" />;
}
