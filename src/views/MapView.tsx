import L from 'leaflet';
import { useEffect, useMemo, useRef, useState } from 'react';
import { fmtShortDate, addDays, diffDays, todayStr } from '../dates';
import { Icon } from '../gfyUi';
import { TILE_URL } from '../tiles';
import { chosenOption, colorIndex, liveLegs, liveStops, schedule } from '../model';
import { esc } from '../html';
import { go } from '../nav';
import { useStore } from '../store';
import { iconSvgString } from '../glyphs';
import { modeIcon } from '../gfyUi';
import { laneIndex, offsetLine } from '../lanes';
import { bundledRail } from '../rail';
import { neRail } from '../ne';
import { arc, cached, kindOf, diag, retryFailed, route, routeKey, type Line } from '../routes';

const railLine = async (a: { lat: number; lng: number }, b: { lat: number; lng: number }) =>
  (await neRail(a, b).catch(() => null)) ?? bundledRail(a, b);

// Leaflet draws SVG with colour attributes, which cannot hold var(): read the theme's colour once.
const token = (n: string) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

export function MapView() {
  const { plan } = useStore();
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const fitted = useRef(false);
  const [lines, setLines] = useState<Record<string, Line>>({});
  const [err, setErr] = useState('');
  const [zoom, setZoom] = useState(5);
  const [retry, setRetry] = useState(0);
  const me = useRef<L.LayerGroup | null>(null);
  const s = useMemo(() => schedule(plan), [plan]);
  const ci = useMemo(() => colorIndex(plan, s), [plan, s]);
  const today = diffDays(plan.start, todayStr());
  const nowId = s.path.find((id) => s.arrive[id] <= today && today <= s.arrive[id] + plan.stops[id].nights);

  useEffect(() => {
    const m = L.map(el.current!, { zoomControl: true, attributionControl: true }).setView([15, 103], 5);
    L.tileLayer(TILE_URL, {
      maxZoom: 18,
      crossOrigin: true,
      attribution: '\u00a9 OpenStreetMap',
    }).addTo(m);
    m.attributionControl.setPrefix(`build ${__BUILD__} | Leaflet`);
    layer.current = L.layerGroup().addTo(m);
    map.current = m;
    m.on('zoomend', () => setZoom(m.getZoom()));
    setTimeout(() => m.invalidateSize(), 50);
    return () => {
      m.remove();
      map.current = null;
      fitted.current = false;
    };
  }, []);

  const jobs = useMemo(
    () =>
      liveLegs(plan)
        .map((l) => {
          const f = plan.stops[l.from];
          const t = plan.stops[l.to];
          const o = chosenOption(l);
          if (!o || f.lat === null || f.lng === null || t.lat === null || t.lng === null) return null;
          const kind = kindOf(o.mode);
          if (kind === 'straight') return null;
          const a = { lat: f.lat, lng: f.lng };
          const b = { lat: t.lat, lng: t.lng };
          return { key: routeKey(kind, a, b), kind, a, b, active: s.activeLegs.has(l.id) };
        })
        .filter((j): j is NonNullable<typeof j> => !!j)
        .sort((x, y) => Number(y.active) - Number(x.active)),
    [plan, s],
  );
  const jobsKey = jobs.map((j) => j.key).join('|');

  useEffect(() => {
    let dead = false;
    (async () => {
      const hit = await Promise.all(jobs.map((j) => (j.kind === 'rail' ? railLine(j.a, j.b) : cached(j.kind, j.a, j.b))));
      if (dead) return;
      setLines((p) => {
        const n = { ...p };
        jobs.forEach((j, i) => {
          const l = hit[i];
          if (l && !n[j.key]) n[j.key] = l;
        });
        return n;
      });
      for (let i = 0; i < jobs.length; i++) {
        if (dead) return;
        const j = jobs[i];
        if (hit[i]) continue;
        if (j.kind === 'rail') continue;
        const line = await route(j.kind, j.a, j.b);
        if (dead || !line) continue;
        setLines((p) => (p[j.key] ? p : { ...p, [j.key]: line }));
      }
      if (!dead) setErr([diag.road && `road: ${diag.road}`].filter(Boolean).join(' | '));
    })();
    return () => {
      dead = true;
    };
  }, [jobsKey, retry]);

  const geoms = useMemo(() => {
    const out: { id: string; from: string; o: ReturnType<typeof chosenOption>; active: boolean; pts: L.LatLngTuple[] }[] = [];
    for (const l of liveLegs(plan)) {
      const f = plan.stops[l.from];
      const t = plan.stops[l.to];
      if (f.lat === null || f.lng === null || t.lat === null || t.lng === null) continue;
      const a: L.LatLngTuple = [f.lat, f.lng];
      const b: L.LatLngTuple = [t.lat, t.lng];
      const o = chosenOption(l);
      const kind = o ? kindOf(o.mode) : 'straight';
      const pts: L.LatLngTuple[] = kind === 'air' ? arc({ lat: a[0], lng: a[1] }, { lat: b[0], lng: b[1] }) : lines[routeKey(kind, { lat: a[0], lng: a[1] }, { lat: b[0], lng: b[1] })] ?? [a, b];
      out.push({ id: l.id, from: l.from, o, active: s.activeLegs.has(l.id), pts });
    }
    return out;
  }, [plan, s, lines]);
  const lanes = useMemo(() => laneIndex(geoms), [geoms]);

  useEffect(() => {
    const m = map.current;
    const g = layer.current;
    if (!m || !g) return;
    g.clearLayers();
    const pts: L.LatLngTuple[] = [];
    const stops = liveStops(plan);
    const at = (id: string): L.LatLngTuple | null => {
      const x = plan.stops[id];
      return x.lat === null || x.lng === null ? null : [x.lat, x.lng];
    };
    const LANE_PX = 7;
    for (const gm of geoms) {
      const k = lanes[gm.id] ?? 0;
      const pts2 = k ? offsetLine(gm.pts, k * LANE_PX, (p) => m.project(p, m.getZoom()), (x, y) => { const q = m.unproject([x, y], m.getZoom()); return [q.lat, q.lng]; }) : gm.pts;
      const o = gm.o;
      const line = L.polyline(pts2, {
        className: `lc${ci[gm.from]}`,
        weight: gm.active ? 5 : 3,
        dashArray: gm.active ? undefined : '6 8',
        opacity: gm.active ? 0.95 : 0.6,
      }).addTo(g);
      if (o) line.bindTooltip(`${iconSvgString(modeIcon(o.mode))} ${esc(o.mode)}${o.duration ? ' · ' + esc(o.duration) : ''}${o.overnight ? ' ' + iconSvgString('moon') : ''}`, { sticky: true });
    }
    for (const x of stops) {
      const p = at(x.id);
      if (!p) continue;
      pts.push(p);
      const idx = s.path.indexOf(x.id);
      const html = `<div class="pin ${idx >= 0 ? 'on' : 'alt'}${x.id === nowId ? ' now' : ''}${idx >= 0 && s.arrive[x.id] + x.nights < today ? ' past' : ''}" style="background:var(--c${ci[x.id]})">${idx >= 0 ? idx + 1 : '·'}</div>`;
      const mk = L.marker(p, { icon: L.divIcon({ html, className: '', iconSize: [26, 26], iconAnchor: [13, 13] }) }).addTo(g);
      const d = s.arrive[x.id] !== undefined ? `${fmtShortDate(addDays(plan.start, s.arrive[x.id]))} · ` : '';
      mk.bindTooltip(idx >= 0 ? esc(x.name) : `${esc(x.name)} (${d}${esc(x.nights)}n)`, { permanent: idx >= 0, direction: 'right', offset: [10, 0], className: 'maplabel' });
      mk.on('click', () => go({ view: 'place', id: x.id }));
    }
    if (!fitted.current && pts.length) {
      m.fitBounds(L.latLngBounds(pts), { padding: [30, 30] });
      fitted.current = true;
    }
  }, [plan, s, ci, nowId, geoms, lanes, zoom]);

  const locate = () => {
    const m = map.current;
    if (!m) return;
    if (!navigator.geolocation) return alert('Location not available');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        me.current?.remove();
        const ll: L.LatLngTuple = [pos.coords.latitude, pos.coords.longitude];
        me.current = L.layerGroup([
          L.circle(ll, { radius: pos.coords.accuracy, color: token('--c0'), weight: 1, fillOpacity: 0.12 }),
          L.circleMarker(ll, { radius: 7, color: token('--bg'), weight: 2, fillColor: token('--c0'), fillOpacity: 1 }),
        ]).addTo(m);
        m.setView(ll, Math.max(m.getZoom(), 9));
      },
      () => alert('Could not get your location'),
      { enableHighAccuracy: true, timeout: 15000 },
    );
  };

  const missing = liveStops(plan).filter((x) => x.lat === null);
  return (
    <div className="mapwrap">
      <div ref={el} className="map" />
      <button className="locate" aria-label="my location" onClick={locate}><Icon name="locate" size={22} /></button>
      {err && (
        <div className="maphint">
          Routing failed ({err}){' '}
          <button type="button" className="linkbtn" onClick={() => { retryFailed(); setErr(''); setRetry((n) => n + 1); }}>Retry</button>
        </div>
      )}
      {missing.length > 0 && (
        <div className="maphint">
          No coordinates: {missing.map((x, i) => (
            <a key={x.id} href={`#/place/${x.id}`}>{i ? ', ' : ''}{x.name || 'Unnamed'}</a>
          ))}
        </div>
      )}
    </div>
  );
}
