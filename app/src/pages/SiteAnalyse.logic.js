// The logic of the "Site-analyse" screen. The markup is the template's (SiteAnalyse.dc.html); the template drew a
// made-up street, this logic loads the real surroundings of the chosen address or plan boundary: BAG, 3D BAG,
// Kadaster, BGT, CBS and Open-Meteo. Coordinates are RD metres relative to the site (see ../site/geo.ts).
import { DCLogic } from '../dc/runtime';
import { routeParam } from '../router';
import { shell } from '../library/shell';
import { boxOf, centroid, fmt, grow, inside, perimeter } from '../site/geo';
import { COMPASS, fetch3dBag, fetchBuildings, fetchBuurt, fetchParcels, fetchSurfaces, fetchWind, placeAt, searchPlaces, SOURCES, SURFACE_STYLE } from '../site/sources';
import { buildingFill, legendFor, planArea, siteStats } from '../site/analysis';
import { clock, dutchTime, shadowVector, sunPosition, sunTimes } from '../site/sun';
import { largest, placeDrawing, readDrawing } from '../site/imports';
import { buildObj } from '../site/model3d';
import { Dxf, fileName, saveBinary, saveText, toCsv } from '../site/cad';
import { svgToPng } from '../site/png';

const THEMES = [['ondergrond', 'Ondergrond'], ['functie', 'Functie'], ['bouwjaar', 'Bouwjaar'], ['hoogte', 'Hoogte'], ['figuur-grond', 'Figuur-grond']];
const LAYERS = [['ondergrond', 'Ondergrond (BGT)'], ['percelen', 'Percelen'], ['gebouwen', 'Gebouwen'], ['schaduw', 'Schaduw'], ['zon', 'Zonnebaan'], ['wind', 'Wind'], ['marge', 'Analysegebied'], ['eigen', 'Eigen laag']];
const LOADING = { bag: 'BAG panden', bag3d: '3D BAG', percelen: 'percelen', bgt: 'BGT', cbs: 'CBS buurt', wind: 'wind', plaats: 'adres' };
const RATIO = 0.56; // the map stage on a 1440 by 1000 screen is about 472 by 840 px

const pathD = (r, close) => r.length ? 'M' + r.map(([x, y]) => x.toFixed(1) + ',' + (-y).toFixed(1)).join('L') + (close === false ? '' : 'Z') : '';
const signed = (r) => { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
const ccw = (r) => (signed(r) < 0 ? r.slice().reverse() : r);
const errorText = (e) => (e instanceof Error ? e.message : String(e)).replace(/^Error: /, '');
const pct = (v) => fmt(v * 100) + ' %';
const num = (v, suffix) => (v === undefined || v === null || v === '' || isNaN(Number(v)) ? undefined : fmt(Number(v), Number(v) % 1 ? 1 : 0) + (suffix || ''));

function pickFile(accept) {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file'; input.accept = accept;
    input.onchange = () => resolve(input.files && input.files[0] ? input.files[0] : null);
    input.click();
  });
}

class Component extends DCLogic {
  constructor(props) {
    super(props);
    const year = new Date().getFullYear();
    this.state = {
      q: '', hits: [], hitsOpen: false, place: null, margin: 100, theme: 'ondergrond',
      layers: { ondergrond: true, percelen: true, gebouwen: true, schaduw: true, zon: true, wind: true, marge: true, eigen: false },
      day: year + '-06-21', minutes: 15 * 60, sel: null, frame: 'lokaal', notice: 'Zoek een adres of perceel, of importeer een plangrens.',
      planImported: null, planIds: [], own: null, loading: {},
      buildings: [], models: new Map(), parcels: [], surfaces: [], buurt: null, wind: null
    };
    this.cache = { surfaces: [], parcels: new Map(), buildings: new Map(), shadowKey: '', shadowD: '' };
  }
  componentDidMount() {
    // Opened from a project with its address: look it up and load the surroundings.
    const address = routeParam();
    if (!address) return;
    this.setState({ q: address });
    const ctl = this.searchCtl = new AbortController();
    searchPlaces(address, ctl.signal).then((hits) => { if (hits[0]) this.choose(hits[0]); else this.setState({ notice: 'Adres niet gevonden: ' + address }); })
      .catch((e) => this.setState({ notice: 'Zoeken lukte niet: ' + errorText(e) }));
  }
  componentWillUnmount() {
    if (this.ctl) this.ctl.abort();
    clearTimeout(this.searchTimer); clearTimeout(this.marginTimer);
  }

  // ── Search ──
  search(text) {
    clearTimeout(this.searchTimer);
    if (this.searchCtl) this.searchCtl.abort();
    if (text.trim().length < 3) { this.setState({ hits: [] }); return; }
    this.searchTimer = setTimeout(() => {
      const ctl = this.searchCtl = new AbortController();
      searchPlaces(text.trim(), ctl.signal).then((hits) => this.setState({ hits, hitsOpen: true }))
        .catch((e) => { if (!ctl.signal.aborted) this.setState({ notice: 'Zoeken lukte niet: ' + errorText(e) }); });
    }, 250);
  }
  choose(place) {
    this.setState({ place, q: place.name, hitsOpen: false, hits: [], planImported: null, planIds: [], sel: null, notice: '' });
    this.load();
  }

  // ── Loading the surroundings ──
  load() {
    const st = this.state, place = st.place;
    if (!place) return;
    if (this.ctl) this.ctl.abort();
    const ctl = this.ctl = new AbortController(), sig = ctl.signal, origin = place.rd;
    const base = st.planImported ? boxOf(st.planImported) : { minX: 0, minY: 0, maxX: 0, maxY: 0 };
    const local = grow(base, st.margin + 40);
    const box = { minX: local.minX + origin[0], minY: local.minY + origin[1], maxX: local.maxX + origin[0], maxY: local.maxY + origin[1] };
    this.cache = { surfaces: [], parcels: new Map(), buildings: new Map(), shadowKey: '', shadowD: '' };
    this.setState({ buildings: [], models: new Map(), parcels: [], surfaces: [], buurt: null, loading: { bag: 1, bag3d: 1, percelen: 1, bgt: 1, cbs: 1, wind: 1 } });
    const done = (key, patch, note) => {
      if (sig.aborted) return;
      const loading = Object.assign({}, this.state.loading); delete loading[key];
      this.setState(Object.assign({ loading }, patch || {}, note ? { notice: note } : {}));
    };
    const run = (key, job, apply) => job().then((r) => done(key, apply(r))).catch((e) => { if (!sig.aborted) done(key, null, 'Niet geladen: ' + LOADING[key] + ' (' + errorText(e) + ')'); });
    run('bag', () => fetchBuildings(box, origin, sig), (r) => { this.cache.buildings = new Map(); this.cache.shadowKey = ''; return { buildings: r.buildings }; });
    run('bag3d', () => fetch3dBag(box, origin, sig), (r) => { this.cache.shadowKey = ''; return { models: r.models }; });
    run('percelen', () => fetchParcels(box, origin, sig), (r) => {
      const patch = { parcels: r.parcels };
      if (!this.state.planImported && !this.state.planIds.length) {
        const under = r.parcels.find((p) => inside([0, 0], p.ring));
        if (under) patch.planIds = [under.id];
      }
      this.cache.parcels = new Map();
      return patch;
    });
    run('bgt', () => fetchSurfaces(box, origin, sig), (r) => { this.cache.surfaces = r.surfaces.map((s) => ({ d: s.rings.map((ring) => pathD(ring)).join(''), fill: SURFACE_STYLE[s.kind].fill })); return { surfaces: r.surfaces }; });
    run('cbs', () => fetchBuurt(origin, sig), (buurt) => ({ buurt }));
    run('wind', () => fetchWind(place.lat, place.lon, sig), (wind) => ({ wind }));
  }

  // ── Imports ──
  async importFile(as) {
    const file = await pickFile('.geojson,.json,.dxf');
    if (!file) return;
    try {
      const drawing = await readDrawing(file);
      let place = this.state.place;
      if (drawing.frame === 'lokaal' && !place) throw new Error('dit bestand heeft geen RD-coördinaten. Zoek eerst een adres; de tekening komt dan rond dat punt.');
      if (as === 'plan') {
        const outline = largest(drawing.polygons);
        if (!outline) throw new Error('het bestand bevat geen gesloten vorm voor een plangrens');
        if (drawing.frame === 'rd') {
          const c = centroid(outline);
          this.setState({ loading: Object.assign({}, this.state.loading, { plaats: 1 }) });
          place = await placeAt([Math.round(c[0]), Math.round(c[1])], new AbortController().signal);
        }
        const placed = placeDrawing({ ...drawing, polygons: [outline], lines: [] }, place.rd);
        this.setState({ place, q: place.name, planImported: placed.polygons, planIds: [], sel: null,
          notice: 'Plangrens uit ' + file.name + ' (' + drawing.note + '): ' + fmt(planArea(placed.polygons)) + ' m².' });
        this.load();
      } else {
        const placed = placeDrawing(drawing, place.rd);
        this.setState({ own: { name: file.name, polygons: placed.polygons, lines: placed.lines }, layers: Object.assign({}, this.state.layers, { eigen: true }),
          notice: file.name + ' (' + drawing.note + '): ' + drawing.polygons.length + ' vlakken, ' + drawing.lines.length + ' lijnen.' });
      }
    } catch (e) {
      this.setState({ notice: 'Importeren lukte niet: ' + errorText(e) });
    }
  }

  // ── Derived data ──
  plan() {
    const st = this.state;
    return st.planImported || st.parcels.filter((p) => st.planIds.includes(p.id)).map((p) => p.ring);
  }
  withHeights() {
    const st = this.state;
    return st.buildings.map((b) => {
      const m = st.models.get(b.id);
      return m && m.roof !== undefined && m.ground !== undefined ? Object.assign({}, b, { height: Math.round((m.roof - m.ground) * 10) / 10, ground: m.ground, roof: m.roof }) : b;
    });
  }
  area() {
    const plan = this.plan();
    return grow(plan.length ? boxOf(plan) : { minX: 0, minY: 0, maxX: 0, maxY: 0 }, this.state.margin);
  }

  // ── Exports ──
  async exportAs(kind) {
    const st = this.state;
    if (!st.place) { this.setState({ notice: 'Kies eerst een locatie.' }); return; }
    const base = fileName(st.place.name.replace(/^Bij /, '') + ' site-analyse');
    const offset = st.frame === 'rd' ? st.place.rd : [0, 0];
    const pt = ([x, y]) => [x + offset[0], y + offset[1]];
    const buildings = this.withHeights(), plan = this.plan(), area = this.area();
    const svgText = () => {
      const svg = document.querySelector('.p-siteanalyse .stage svg');
      const copy = svg.cloneNode(true);
      const r = svg.getBoundingClientRect();
      copy.setAttribute('width', String(Math.round(r.width))); copy.setAttribute('height', String(Math.round(r.height)));
      return { text: '<?xml version="1.0" encoding="UTF-8"?>\n' + new XMLSerializer().serializeToString(copy), w: r.width, h: r.height };
    };
    try {
      let saved = false, note = '';
      if (kind === 'svg') { saved = await saveText(base + '.svg', svgText().text); note = base + '.svg opgeslagen: de kaart zoals hij in beeld staat.'; }
      if (kind === 'png') { const s = svgText(); saved = await saveBinary(base + '.png', await svgToPng(s.text, s.w, s.h)); note = base + '.png opgeslagen, twee keer de schermgrootte.'; }
      if (kind === 'dxf') {
        const dxf = new Dxf();
        dxf.layer('PLANGEBIED', 1).layer('ANALYSEGEBIED', 8).layer('PANDEN', 7).layer('PERCELEN', 9).layer('EIGEN_LAAG', 5).layer('PANDEN_HOOGTE', 8);
        for (const k of Object.keys(SURFACE_STYLE)) dxf.layer('BGT_' + k.toUpperCase(), SURFACE_STYLE[k].aci);
        for (const s of st.surfaces) for (const r of s.rings) dxf.polyline('BGT_' + s.kind.toUpperCase(), r.map(pt), true);
        for (const p of st.parcels) dxf.polyline('PERCELEN', p.ring.map(pt), true);
        for (const b of buildings) {
          dxf.polyline('PANDEN', b.ring.map(pt), true);
          for (const h of b.holes) dxf.polyline('PANDEN', h.map(pt), true);
          if (b.height !== undefined) { const c = pt(centroid(b.ring)); dxf.text('PANDEN_HOOGTE', [c[0], c[1], 0], 1.2, fmt(b.height, 1) + ' m'); }
        }
        for (const r of plan) dxf.polyline('PLANGEBIED', r.map(pt), true);
        dxf.polyline('ANALYSEGEBIED', [[area.minX, area.minY], [area.maxX, area.minY], [area.maxX, area.maxY], [area.minX, area.maxY]].map(pt), true);
        if (st.own) { for (const r of st.own.polygons) dxf.polyline('EIGEN_LAAG', r.map(pt), true); for (const l of st.own.lines) dxf.polyline('EIGEN_LAAG', l.map(pt)); }
        saved = await saveText(base + '.dxf', dxf.toString());
        note = base + '.dxf opgeslagen met lagen PLANGEBIED, PANDEN, PERCELEN en BGT, ' + (st.frame === 'lokaal' ? 'nulpunt op de locatie' : 'in RD') + '.';
      }
      if (kind === 'obj') {
        const r = buildObj(st.models, buildings, { frame: st.frame, origin: st.place.rd, area, plan: plan[0] || null, ground: true });
        saved = await saveText(base + ' ' + st.margin + ' m.obj', r.text);
        note = 'OBJ ' + st.margin + ' m: ' + r.modelled + ' panden als 3D BAG-model, ' + r.boxed + ' als blok, met maaiveld en plangrens. '
          + (st.frame === 'lokaal' ? 'Nulpunt is het midden van de locatie op maaiveld (' + fmt(r.ground, 2) + ' m NAP).' : 'Coördinaten in RD, hoogte in m NAP.');
      }
      if (kind === 'csv') {
        saved = await saveText(base + ' panden.csv', toCsv([
          ['BAG-id', 'Bouwjaar', 'Gebruiksdoel', 'Status', 'Verblijfsobjecten', 'Footprint m²', 'Hoogte m', 'Maaiveld m NAP'],
          ...buildings.map((b) => [b.id, b.year ?? '', b.uses.join(', '), b.status, b.units, Math.round(b.area), b.height ?? '', b.ground ?? ''])
        ]));
        note = base + ' panden.csv opgeslagen: ' + buildings.length + ' panden met bouwjaar, functie en hoogte.';
      }
      if (saved) this.setState({ notice: note });
    } catch (e) {
      this.setState({ notice: 'Exporteren lukte niet: ' + errorText(e) });
    }
  }

  renderVals() {
    const st = this.state, sideShut = !!st.sideShut, L = st.layers, set = (patch) => this.setState(patch);
    const place = st.place, plan = this.plan(), box = this.area(), buildings = this.withHeights();
    const pts = plan.flat();
    const centre = pts.length ? [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length] : [0, 0];
    const cx = (box.minX + box.maxX) / 2, cy = (box.minY + box.maxY) / 2;
    const vw = Math.max(box.maxX - box.minX, (box.maxY - box.minY) * RATIO) * 1.12, vh = vw / RATIO;
    const x0 = cx - vw / 2, yTop = cy + vh / 2, k = vw / 472; // k: metres per screen pixel
    const year = st.day.slice(0, 4);

    // Shadows for the chosen moment, recomputed only when the moment or the buildings change.
    const sun = place ? (date, m) => sunPosition(dutchTime(date, m), place.lat, place.lon) : null;
    const now = sun ? sun(st.day, st.minutes) : { altitude: -1, azimuth: 0 };
    const shadowKey = [st.day, st.minutes, buildings.length, st.models.size, L.schaduw].join('|');
    if (this.cache.shadowKey !== shadowKey) {
      let d = '';
      const vec = L.schaduw && now.altitude > 0.5 ? shadowVector(now) : null;
      if (vec) for (const b of buildings) {
        if (b.height === undefined) continue;
        const sx = vec[0] * b.height, sy = vec[1] * b.height, r = b.ring;
        d += pathD(ccw(r.map(([x, y]) => [x + sx, y + sy])));
        for (let i = 0; i < r.length; i++) { const a = r[i], c = r[(i + 1) % r.length]; d += pathD(ccw([a, c, [c[0] + sx, c[1] + sy], [a[0] + sx, a[1] + sy]])); }
      }
      this.cache.shadowKey = shadowKey; this.cache.shadowD = d;
    }

    // Sun path: the sun's direction in plan, nearer the centre the higher it stands.
    const R = Math.min(box.maxX - box.minX, box.maxY - box.minY) * 0.42;
    const proj = (p) => { const r = R * (90 - p.altitude) / 90, a = p.azimuth * Math.PI / 180; return [centre[0] + r * Math.sin(a), centre[1] + r * Math.cos(a)]; };
    const arc = (date) => { const out = []; if (sun) for (let m = 0; m <= 1440; m += 10) { const p = sun(date, m); if (p.altitude >= 0) out.push(proj(p)); } return out; };
    const summer = arc(year + '-06-21'), winter = arc(year + '-12-21'), equinox = arc(year + '-03-20');
    const nowPt = now.altitude > 0 ? proj(now) : [-99999, -99999], mid = (a) => a[Math.floor(a.length / 2)] || [0, 0];

    // Wind arrows from the prevailing direction.
    let windD = '';
    if (st.wind) {
      const from = st.wind.prevailing * 22.5 * Math.PI / 180, dir = [-Math.sin(from), -Math.cos(from)], side = [-dir[1], dir[0]], span = Math.min(box.maxX - box.minX, box.maxY - box.minY);
      const start = [centre[0] - dir[0] * span * 0.62, centre[1] - dir[1] * span * 0.62];
      for (const j of [-2, -1, 0, 1, 2]) {
        const o = [start[0] + side[0] * j * span * 0.045, start[1] + side[1] * j * span * 0.045], len = span * (0.24 - Math.abs(j) * 0.025), line = [];
        for (let t = 0; t <= 1.0001; t += 0.1) { const w = Math.sin(t * Math.PI * 2) * span * 0.008; line.push([o[0] + dir[0] * len * t + side[0] * w, o[1] + dir[1] * len * t + side[1] * w]); }
        const e = line[line.length - 1], hs = span * 0.012;
        windD += pathD(line, false) + pathD([[e[0] - dir[0] * hs + side[0] * hs * 0.6, e[1] - dir[1] * hs + side[1] * hs * 0.6], e, [e[0] - dir[0] * hs - side[0] * hs * 0.6, e[1] - dir[1] * hs - side[1] * hs * 0.6]], false);
      }
    }

    // Figures inside the analysis area.
    const stats = siteStats(box, buildings, st.surfaces, SURFACE_STYLE, false);
    const bar = (i) => ({ label: i.label, fill: i.fill, w: Math.max(1, i.share * 100) + '%', pct: pct(i.share) });
    const sel = buildings.find((b) => b.id === st.sel) || null;
    const legend = legendFor(st.theme);
    const times = (date) => {
      if (!place) return '—';
      const t = sunTimes(date, place.lat, place.lon);
      let max = 0; for (let m = 0; m < 1440; m += 10) max = Math.max(max, sun(date, m).altitude);
      return t ? clock(t.rise) + ' tot ' + clock(t.set) + ', max ' + fmt(max) + '°' : 'max ' + fmt(max) + '°';
    };
    const nice = [10, 20, 25, 50, 100, 200, 250, 500, 1000].find((n) => n / k >= 90) || 1000;
    const loadingNames = Object.keys(st.loading).map((key) => LOADING[key]);
    const notice = loadingNames.length ? 'Laden: ' + loadingNames.join(', ') + '…' : st.notice;
    const day = (label, md) => ({ label, pressed: st.day.slice(4) === md ? 'true' : 'false', pick: () => set({ day: year + md }) });
    const dateLabel = { '-03-20': '20 maart', '-06-21': '21 juni', '-12-21': '21 december' }[st.day.slice(4)] || st.day;
    const b = st.buurt;

    // Paths of the data, built once per load.
    if (this.cache.parcels.size !== st.parcels.length) this.cache.parcels = new Map(st.parcels.map((p) => [p.id, pathD(p.ring) + p.holes.map((h) => pathD(h)).join('')]));
    const bPath = (x) => { let d = this.cache.buildings.get(x.id + ':' + x.ring[0][0]); if (!d) { d = pathD(x.ring) + x.holes.map((h) => pathD(h)).join(''); this.cache.buildings.set(x.id + ':' + x.ring[0][0], d); } return d; };

    return {
      ...shell(this, 'site'),
      q: st.q,
      typeQ: (e) => { const q = e.target.value; set({ q, hitsOpen: true }); this.search(q); },
      openHits: () => set({ hitsOpen: true }),
      showHits: st.hitsOpen && st.hits.length > 0,
      hits: st.hits.map((h) => ({ name: h.name, type: h.type, pick: () => this.choose(h) })),
      margin: st.margin,
      setMargin: (e) => { set({ margin: +e.target.value }); clearTimeout(this.marginTimer); this.marginTimer = setTimeout(() => this.load(), 400); },
      importPlan: () => this.importFile('plan'),
      importLayer: () => { if (!st.place) { set({ notice: 'Kies eerst een locatie, dan komt de laag rond dat punt.' }); return; } this.importFile('laag'); },
      themes: THEMES.map(([v, l]) => ({ label: l, pressed: st.theme === v ? 'true' : 'false', pick: () => set({ theme: v }) })),
      layerList: LAYERS.map(([key, label]) => ({ label, on: !!L[key], toggle: () => set({ layers: Object.assign({}, L, { [key]: !L[key] }) }) })),
      dateLabel, timeLabel: clock(st.minutes), minutes: st.minutes, setMinutes: (e) => set({ minutes: +e.target.value }),
      days: [day('21 mrt', '-03-20'), day('21 jun', '-06-21'), day('21 dec', '-12-21')],
      frameLocal: st.frame === 'lokaal' ? 'true' : 'false', frameRd: st.frame === 'rd' ? 'true' : 'false',
      pickLocal: () => set({ frame: 'lokaal' }), pickRd: () => set({ frame: 'rd' }),
      exports: [['SVG', 'svg'], ['PNG', 'png'], ['DXF', 'dxf'], ['OBJ 3D', 'obj'], ['CSV', 'csv']].map(([label, kind]) => ({ label, run: () => this.exportAs(kind) })),
      vb: [x0, -yTop, vw, vh].map((n) => n.toFixed(1)).join(' '),
      showGround: L.ondergrond, surfaces: this.cache.surfaces,
      showParcels: L.percelen,
      parcels: st.parcels.map((p) => ({
        d: this.cache.parcels.get(p.id), fill: st.planIds.includes(p.id) ? 'rgba(213,89,62,0.06)' : 'transparent',
        pick: () => {
          if (st.planImported) return;
          const on = st.planIds.includes(p.id);
          if (on && st.planIds.length === 1) return;
          set({ sel: null, planIds: on ? st.planIds.filter((x) => x !== p.id) : st.planIds.concat(p.id) });
        }
      })),
      shadowD: this.cache.shadowD,
      showBuildings: L.gebouwen,
      buildings: buildings.map((x) => ({
        d: bPath(x), fill: buildingFill(x, st.theme), stroke: x.id === st.sel ? '#161615' : st.theme === 'figuur-grond' ? 'none' : '#8f8e88', sw: x.id === st.sel ? 2 * k : 0.5 * k,
        pick: () => set({ sel: x.id })
      })),
      showOwn: L.eigen && !!st.own,
      ownD: st.own ? st.own.polygons.map((r) => pathD(r)).join('') + st.own.lines.map((l) => pathD(l, false)).join('') : '',
      showArea: L.marge && !!place, areaD: pathD([[box.minX, box.minY], [box.maxX, box.minY], [box.maxX, box.maxY], [box.minX, box.maxY]]),
      showSun: L.zon && !!place,
      sun: {
        band: pathD(summer.concat(winter.slice().reverse())), summer: pathD(summer, false), winter: pathD(winter, false), equinox: pathD(equinox, false),
        cx: centre[0], cy: -centre[1], r: R, nx: nowPt[0], ny: -nowPt[1], nr: 4.5 * k,
        sx: mid(summer)[0], sy: -mid(summer)[1] - 6 * k, wx: mid(winter)[0], wy: -mid(winter)[1] + 14 * k
      },
      showWind: L.wind && !!st.wind, windD,
      planD: plan.map((r) => pathD(r)).join(''),
      placeName: place ? place.name.replace(/^Bij /, '').split(',')[0] : 'Site-analyse',
      subtitle: THEMES.find((t) => t[0] === st.theme)[1] + ' · marge ' + st.margin + ' m',
      fs: { t: 17 * k, s: 11 * k, m: 10 * k, sw: 12 * k, bar: 4 * k, line: 0.8 * k },
      tb: { w: 232 * k, x: x0 + 8 * k, y: -yTop + 8 * k, h: (64 + (legend.length ? 12 + legend.length * 18 : 0)) * k, tx: x0 + 20 * k, t1: -yTop + 34 * k, t2: -yTop + 54 * k },
      legend: legend.map((l, i) => ({ label: l.label, fill: l.fill, x: x0 + 20 * k, y: -yTop + (74 + i * 18) * k, tx: x0 + 40 * k, ty: -yTop + (84 + i * 18) * k })),
      northD: (() => { const nx = x0 + 28 * k, ny = -yTop + vh - 56 * k; return 'M' + nx + ',' + (ny - 12 * k) + 'L' + (nx + 6 * k) + ',' + (ny + 6 * k) + 'L' + nx + ',' + (ny + 2 * k) + 'L' + (nx - 6 * k) + ',' + (ny + 6 * k) + 'Z'; })(),
      north: { x: x0 + 28 * k, y: -yTop + vh - 36 * k },
      scale: { x: x0 + 56 * k, x2: x0 + 56 * k + nice / 2, x3: x0 + 56 * k + nice, half: nice / 2, label: fmt(nice) + ' m', y: -yTop + vh - 40 * k, ty: -yTop + vh - 24 * k },
      hasNotice: !!notice, notice, clearNotice: () => set({ notice: '' }),
      locRows: place ? [
        { k: 'Adres', v: place.name.replace(/^Bij /, '') }, { k: 'Buurt', v: place.buurt }, { k: 'Wijk', v: place.wijk }, { k: 'Gemeente', v: place.gemeente },
        { k: 'RD', v: fmt(place.rd[0]) + ', ' + fmt(place.rd[1]) },
        { k: 'Plangebied', v: plan.length ? fmt(planArea(plan)) + ' m², omtrek ' + fmt(plan.reduce((s, r) => s + perimeter(r), 0)) + ' m' : undefined },
        { k: 'Percelen', v: st.parcels.filter((p) => st.planIds.includes(p.id)).map((p) => p.label + ' (' + fmt(p.area) + ' m²)').join(', ') || undefined }
      ].filter((r) => r.v) : [{ k: 'Adres', v: 'Nog geen locatie gekozen' }],
      hasSel: !!sel,
      selRows: sel ? [
        { k: 'BAG-id', v: sel.id }, { k: 'Bouwjaar', v: sel.year ? String(sel.year) : 'onbekend' }, { k: 'Gebruiksdoel', v: sel.uses.join(', ') || 'onbekend' },
        { k: 'Verblijfsobjecten', v: String(sel.units) }, { k: 'Footprint', v: fmt(sel.area) + ' m²' },
        { k: 'Hoogte', v: sel.height !== undefined ? fmt(sel.height, 1) + ' m (dak 70 %)' : 'niet in 3D BAG' }
      ] : [],
      envTitle: 'Omgeving binnen ' + st.margin + ' m',
      envRows: [
        { k: 'Analysegebied', v: fmt(stats.areaM2 / 10000, 1) + ' ha' }, { k: 'Panden', v: fmt(stats.buildings) }, { k: 'Verblijfsobjecten', v: fmt(stats.units) },
        { k: 'Bebouwingsgraad', v: pct(stats.coverage) },
        { k: 'Gemiddelde hoogte', v: stats.heights.mean !== undefined ? fmt(stats.heights.mean, 1) + ' m' : '–' },
        { k: 'Hoogste pand', v: stats.heights.max !== undefined ? fmt(stats.heights.max, 1) + ' m' : '–' },
        { k: 'Mediaan bouwjaar', v: stats.medianYear ? String(stats.medianYear) : '–' }
      ],
      useBars: stats.uses.map(bar), yearBars: stats.buildings ? stats.years.map(bar) : [],
      climRows: [
        { k: 'Zon 21 juni', v: times(year + '-06-21') }, { k: 'Zon 21 december', v: times(year + '-12-21') },
        { k: 'Gekozen moment', v: !place ? '—' : now.altitude > 0 ? 'hoogte ' + fmt(now.altitude) + '°, richting ' + fmt(now.azimuth) + '°' : 'zon onder de horizon' },
        { k: 'Wind meest uit', v: st.wind ? COMPASS[st.wind.prevailing] + ' (' + pct(st.wind.share[st.wind.prevailing]) + ' van de uren)' : '—' },
        { k: 'Gemiddelde wind', v: st.wind ? fmt(st.wind.mean, 1) + ' m/s op 10 m, ' + pct(st.wind.strong) + ' boven 8 m/s' : '—' }
      ],
      rose: st.wind ? st.wind.share.map((s, i) => {
        const max = Math.max(...st.wind.share), a1 = (i * 22.5 - 9) * Math.PI / 180, a2 = (i * 22.5 + 9) * Math.PI / 180, r = 70 * s / max;
        return {
      d: 'M0,0L' + (r * Math.sin(a1)).toFixed(1) + ',' + (-r * Math.cos(a1)).toFixed(1) + 'A' + r.toFixed(1) + ',' + r.toFixed(1) + ' 0 0 1 ' + (r * Math.sin(a2)).toFixed(1) + ',' + (-r * Math.cos(a2)).toFixed(1) + 'Z', fill: i === st.wind.prevailing ? '#3b6a8c' : '#a9c2d3' };
      }) : [],
      roseLabel: st.wind ? 'Windroos, meest uit ' + COMPASS[st.wind.prevailing] : 'Windroos',
      windYear: st.wind ? String(st.wind.year) : String(new Date().getFullYear() - 1),
      buurtTitle: b && b.buurtnaam ? 'Buurt ' + b.buurtnaam : 'Buurt',
      buurtRows: b ? [
        { k: 'Inwoners', v: num(b.aantal_inwoners) }, { k: 'Dichtheid', v: num(b.bevolkingsdichtheid_inwoners_per_km2, ' per km²') },
        { k: 'Woningen', v: num(b.woningvoorraad) },
        { k: 'Gemiddelde WOZ', v: b.gemiddelde_woningwaarde !== undefined ? '€ ' + fmt(Number(b.gemiddelde_woningwaarde) * 1000) : undefined },
        { k: 'Koop / huur', v: b.percentage_koopwoningen !== undefined ? b.percentage_koopwoningen + ' % / ' + (b.percentage_huurwoningen ?? '?') + ' %' : undefined },
        { k: 'Treinstation', v: num(b.treinstation_gemiddelde_afstand_in_km, ' km') }, { k: 'Supermarkt', v: num(b.grote_supermarkt_gemiddelde_afstand_in_km, ' km') },
        { k: 'Basisschool', v: num(b.basisonderwijs_gemiddelde_afstand_in_km, ' km') }
      ].filter((r) => r.v) : [{ k: 'Buurtcijfers', v: place ? (st.loading.cbs ? 'laden…' : 'niet gevonden') : '—' }],
      sources: SOURCES
    };
  }
}

export default Component;
