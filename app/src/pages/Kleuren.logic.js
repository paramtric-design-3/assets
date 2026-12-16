// The logic of the "Kleuren — kleuren van het scherm bewaren" screen, as in the Atelier app template (Kleuren.dc.html).
import { DCLogic } from '../dc/runtime';
import { shell } from '../library/shell';
import { colorStore, pickOnScreen, lastPicked } from '../library/colors';

class Component extends DCLogic {
  // Colours and palettes are kept by the colour store, so a pick with the shortcut also lands here.
  setState(patch, done) {
    super.setState(patch, done);
    if (patch && typeof patch === 'object' && ('colors' in patch || 'palettes' in patch || 'palette' in patch)) {
      colorStore.set({ colors: this.state.colors, palettes: this.state.palettes, palette: this.state.palette });
    }
  }
  constructor(props) {
    super(props);
    const d = colorStore.get();
    const last = d.colors.length ? d.colors[d.colors.length - 1].id : null;
    this.state = {
      view: 'days', level: 2, sel: lastPicked ?? last, notice: '', palette: d.palette ?? (d.palettes[0] ? d.palettes[0].id : null), ground: 'white', onTable: null,
      colors: d.colors, palettes: d.palettes
    };
  }
  componentDidMount() {
    this.stop = colorStore.subscribe(() => {
      const d = colorStore.get();
      if (d.colors === this.state.colors && d.palettes === this.state.palettes) return;
      const added = d.colors.length > this.state.colors.length;
      super.setState({ colors: d.colors, palettes: d.palettes, sel: added && lastPicked ? lastPicked : this.state.sel, view: added && this.state.view !== 'table' ? 'days' : this.state.view, notice: '' });
    });
  }
  componentWillUnmount() { if (this.stop) this.stop(); }
  renderVals() {
    const s = this.state;
    const MONTHS = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
    const DAYS = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
    const rgbOf = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
    const lab = (hex) => {
      const lin = rgbOf(hex).map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
      const l = Math.cbrt(0.4122214708 * lin[0] + 0.5363325363 * lin[1] + 0.0514459929 * lin[2]);
      const m = Math.cbrt(0.2119034982 * lin[0] + 0.6806995451 * lin[1] + 0.1073969566 * lin[2]);
      const q = Math.cbrt(0.0883024619 * lin[0] + 0.2817188376 * lin[1] + 0.6299787005 * lin[2]);
      return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * q, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * q, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * q];
    };
    const lch = (hex) => { const o = lab(hex), h = Math.atan2(o[2], o[1]) * 180 / Math.PI; return [o[0], Math.hypot(o[1], o[2]), h < 0 ? h + 360 : h]; };
    const dist = (a, b) => { const x = lab(a), y = lab(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) * 100; };
    const tags = (hex) => {
      const v = lch(hex), out = [];
      if (v[1] < 0.03) out.push('Neutraal'); else out.push(v[2] < 110 || v[2] > 330 ? 'Warm' : 'Koel');
      out.push(v[0] > 0.78 ? 'Licht' : v[0] < 0.45 ? 'Donker' : 'Middentoon');
      if (v[1] > 0.12) out.push('Verzadigd'); else if (v[1] >= 0.03 && v[1] < 0.06) out.push('Gedempt');
      return out;
    };
    const dayKey = (iso) => iso.slice(0, 10);
    const dayLabel = (iso) => { const d = new Date(iso); const t = DAYS[d.getDay()]; return t.charAt(0).toUpperCase() + t.slice(1) + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()]; };
    const time = (iso) => iso.slice(11, 16);
    const shortDate = (iso) => { const d = new Date(iso); return d.getDate() + ' ' + MONTHS[d.getMonth()].slice(0, 3) + ', ' + time(iso); };
    const nameOf = (c) => c.name || 'Uit ' + c.app;
    const where = (c) => c.app + ' · ' + c.win;
    const level = s.level;
    const cell = (c) => ({
      hex: c.hex, name: nameOf(c), where: level >= 3 ? where(c) + ', ' + time(c.at) : '',
      label: nameOf(c) + ', ' + c.hex.toUpperCase(),
      pressed: c.id === s.sel ? 'true' : 'false',
      pick: () => this.setState({ sel: c.id, notice: '' })
    });
    const byDay = {};
    s.colors.slice().sort((a, b) => (a.at < b.at ? 1 : -1)).forEach((c) => { (byDay[dayKey(c.at)] = byDay[dayKey(c.at)] || []).push(c); });
    const days = Object.keys(byDay).sort().reverse().map((k) => {
      const list = byDay[k], apps = [];
      list.forEach((c) => { if (apps.indexOf(c.app) < 0) apps.push(c.app); });
      const times = list.map((c) => time(c.at)).sort();
      const appText = apps.length > 1 ? apps.slice(0, -1).join(', ') + ' en ' + apps[apps.length - 1] : apps[0];
      return {
        label: dayLabel(list[0].at), count: list.length === 1 ? '1 kleur' : list.length + ' kleuren',
        summary: (list.length === 1 ? '1 kleur' : list.length + ' kleuren') + ' uit ' + appText + ', tussen ' + times[0] + ' en ' + times[times.length - 1] + '. ' + list.filter((c) => c.pinned).length + ' vastgezet, ' + list.filter((c) => !c.name).length + ' nog zonder naam.',
        colors: list.map(cell)
      };
    });
    let flatList = [];
    if (s.view === 'pinned') flatList = s.colors.filter((c) => c.pinned);
    if (s.view === 'spectrum') {
      const chromatic = s.colors.filter((c) => lch(c.hex)[1] >= 0.03).sort((a, b) => lch(a.hex)[2] - lch(b.hex)[2]);
      const neutral = s.colors.filter((c) => lch(c.hex)[1] < 0.03).sort((a, b) => lch(b.hex)[0] - lch(a.hex)[0]);
      flatList = chromatic.concat(neutral);
    }
    const selC = s.colors.find((c) => c.id === s.sel) || null;
    const pal = s.palettes.find((p) => p.id === s.palette) || s.palettes[0];
    const palColors = pal ? pal.ids.map((id) => s.colors.find((c) => c.id === id)).filter(Boolean) : [];
    const GROUNDS = { white: ['#ffffff', '#161615'], grey: ['#8a8a86', '#161615'], black: ['#161615', '#ffffff'] };
    const bandKeys = s.ground === 'all' ? ['white', 'grey', 'black'] : [s.ground];
    const LEVELS = ['Alleen kleur', 'Namen', 'Vindplaats', 'Hele dag'];
    const around = selC ? (selC.around || [selC.hex, selC.hex, selC.hex, selC.hex, selC.hex, selC.hex, selC.hex, selC.hex, selC.hex]) : [];
    const rgb = selC ? rgbOf(selC.hex) : [0, 0, 0];
    const o = selC ? lch(selC.hex) : [0, 0, 0];
    const inPal = !!(selC && pal && pal.ids.indexOf(selC.id) >= 0);
    const moveOnTable = (step) => {
      const st = this.state, p = st.palettes.find((x) => x.id === st.palette);
      if (!p) return;
      const ids = p.ids.slice(), i = ids.indexOf(st.sel), j = i + step;
      if (i < 0 || j < 0 || j >= ids.length) return;
      ids[i] = ids[j]; ids[j] = st.sel;
      this.setState({ palettes: st.palettes.map((x) => (x.id === p.id ? Object.assign({}, x, { ids: ids }) : x)) });
    };
    const copy = (text, msg) => {
      try { navigator.clipboard.writeText(text); } catch (e) {}
      this.setState({ notice: msg });
    };
    const sideShut = !!(this.state && this.state.sideShut);
    return {
      sideClass: sideShut ? 'is-collapsed' : '',
      sideLabel: sideShut ? 'Zijbalk uitklappen' : 'Zijbalk inklappen',
      sideOpen: sideShut ? 'false' : 'true',
      toggleSide: () => this.setState({ sideShut: !sideShut }),
      countLabel: s.colors.length + ' kleuren bewaard, ' + s.colors.filter((c) => c.pinned).length + ' vastgezet',
      pick: () => {
        pickOnScreen().then((id) => { if (id) super.setState({ sel: id, notice: '' }); }).catch((e) => this.setState({ notice: e && e.message ? e.message : String(e) }));
      },
      views: [['days', 'Dagen'], ['pinned', 'Vastgezet'], ['spectrum', 'Spectrum'], ['similar', 'Vergelijkbaar'], ['table', 'Tafel']].map((v) => ({
        label: v[1], pressed: s.view === v[0] ? 'true' : 'false', pick: () => this.setState({ view: v[0], notice: '' })
      })),
      viewLabel: { days: 'Dagen', pinned: 'Vastgezet', spectrum: 'Spectrum', similar: 'Vergelijkbaar', table: 'Tafel' }[s.view],
      dialLabel: level + ' · ' + LEVELS[level - 1],
      dialMinOff: level <= 1, dialMaxOff: level >= 4,
      dialDown: () => this.setState({ level: Math.max(1, this.state.level - 1) }),
      dialUp: () => this.setState({ level: Math.min(4, this.state.level + 1) }),
      cols: level === 1 ? 'repeat(10, minmax(0, 1fr))' : 'repeat(6, minmax(0, 1fr))',
      showNames: level >= 2, showSource: level >= 3, showDay: level >= 4,
      isDays: s.view === 'days', isGrid: s.view === 'pinned' || s.view === 'spectrum', isSpectrum: s.view === 'spectrum',
      isSimilar: s.view === 'similar', isTable: s.view === 'table',
      days: days,
      flat: flatList.map(cell),
      gridEmpty: flatList.length === 0,
      emptyText: s.view === 'pinned' ? 'Nog niets vastgezet. Zet een kleur vast op zijn kaart; hij blijft dan bovenaan bij de hand.' : 'Nog geen kleuren bewaard.',
      selName: selC ? nameOf(selC) : 'de gekozen kleur',
      similar: selC ? s.colors.filter((c) => c.id !== selC.id).map((c) => ({ c: c, d: dist(selC.hex, c.hex) })).sort((a, b) => a.d - b.d).slice(0, 8).map((x) => ({
        hex: x.c.hex, name: nameOf(x.c), where: where(x.c), when: shortDate(x.c.at), dist: x.d.toFixed(1).replace('.', ','),
        pick: () => this.setState({ sel: x.c.id })
      })) : [],
      palettes: s.palettes.map((p) => ({ name: p.name, pressed: p.id === s.palette ? 'true' : 'false', pick: () => this.setState({ palette: p.id }) })),
      newPalette: () => {
        const id = Date.now();
        this.setState({ palettes: this.state.palettes.concat({ id: id, name: 'Palet ' + (this.state.palettes.length + 1), ids: [] }), palette: id });
      },
      grounds: [['white', 'Wit'], ['grey', 'Middengrijs'], ['black', 'Zwart'], ['all', 'Alle drie']].map((g) => ({
        label: g[1], pressed: s.ground === g[0] ? 'true' : 'false', pick: () => this.setState({ ground: g[0] })
      })),
      tableEmpty: palColors.length === 0,
      bands: palColors.length ? bandKeys.map((k) => ({ bg: GROUNDS[k][0], fg: GROUNDS[k][1], chips: palColors.map((c) => ({
        hex: c.hex, name: nameOf(c), label: nameOf(c) + ', ' + c.hex.toUpperCase(), pressed: c.id === s.sel ? 'true' : 'false',
        ring: c.id === s.sel ? '0 0 0 3px ' + GROUNDS[k][0] + ', 0 0 0 4px ' + GROUNDS[k][1] : 'none',
        pick: () => this.setState({ sel: c.id })
      })) })) : [],
      moveLeft: () => moveOnTable(-1),
      moveRight: () => moveOnTable(1),
      takeOff: () => {
        const st = this.state;
        this.setState({ palettes: st.palettes.map((p) => (p.id === st.palette ? Object.assign({}, p, { ids: p.ids.filter((id) => id !== st.sel) }) : p)) });
      },
      copyPalette: () => copy(palColors.map((c) => c.hex.toUpperCase()).join('\n'), palColors.length + ' kleuren van ' + (pal ? pal.name : 'het palet') + ' gekopieerd.'),
      hasNotice: !!s.notice, notice: s.notice,
      hasSel: !!selC, noSel: !selC,
      sel: selC ? {
        hex: selC.hex, hexUp: selC.hex.toUpperCase(), name: selC.name, unnamed: !selC.name,
        placeholder: 'Uit ' + selC.app,
        found: where(selC),
        kept: dayLabel(selC.at) + ', ' + time(selC.at),
        rgb: rgb.join(', '),
        oklch: (o[0] * 100).toFixed(1).replace('.', ',') + '%  ' + o[1].toFixed(3).replace('.', ',') + '  ' + Math.round(o[2]) + '°',
        tags: tags(selC.hex).map((t) => ({ label: t })),
        around: around.map((h, i) => ({ hex: h, ring: i === 4 ? '2px solid #ffffff' : 'none' }))
      } : { hex: '#ffffff', hexUp: '', name: '', unnamed: false, placeholder: '', found: '', kept: '', rgb: '', oklch: '', tags: [], around: [] },
      typeName: (e) => {
        const v = e.target.value, st = this.state;
        this.setState({ colors: st.colors.map((c) => (c.id === st.sel ? Object.assign({}, c, { name: v }) : c)) });
      },
      copyHex: () => selC && copy(selC.hex.toUpperCase(), selC.hex.toUpperCase() + ' gekopieerd.'),
      pinLabel: selC && selC.pinned ? 'Losmaken' : 'Vastzetten',
      togglePin: () => {
        const st = this.state;
        this.setState({ colors: st.colors.map((c) => (c.id === st.sel ? Object.assign({}, c, { pinned: !c.pinned }) : c)) });
      },
      paletteLabel: inPal ? 'Op ' + pal.name + ' (tafel openen)' : 'Op palet zetten' + (pal ? ': ' + pal.name : ''),
      toPalette: () => {
        const st = this.state;
        if (!st.sel) return;
        this.setState({ view: 'table', palettes: st.palettes.map((p) => (p.id === st.palette && p.ids.indexOf(st.sel) < 0 ? Object.assign({}, p, { ids: p.ids.concat(st.sel) }) : p)) });
      },
      showSimilar: () => this.setState({ view: 'similar' }),
      removeSel: () => {
        const st = this.state, rest = st.colors.filter((c) => c.id !== st.sel);
        this.setState({ colors: rest, sel: rest.length ? rest[0].id : null, palettes: st.palettes.map((p) => Object.assign({}, p, { ids: p.ids.filter((id) => id !== st.sel) })), notice: '' });
      },
      ...shell(this, 'kleuren'),
    };
  }
}

export default Component;
