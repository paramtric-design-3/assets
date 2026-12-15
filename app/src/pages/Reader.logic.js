// The logic of the "Lezen — PDF en EPUB met markeringen" screen, as in the Atelier app template (Reader.dc.html).
import { DCLogic } from '../dc/runtime';
import { shell } from '../library/shell';
import { library } from '../library/store';
import { readBytes, writeBytes, readJson, writeJson, errorText } from '../library/files';
import { openPdf, pageSentences, paintPage, savePdf } from '../library/pdf';
import { openEpub } from '../library/epub';
import { routeParam, href } from '../router';

// The reader. With a file from disk (the address names it) it reads the PDF or EPUB; in a browser without a file it
// shows the template's two example documents. Marks in a PDF are saved in the PDF; marks in an e-book in
// "<book>.epub.marks.json" next to it, because an EPUB has no place for them.
const ME = 'f'; // the id of the open file in the keys of marks and ink

class Component extends DCLogic {
  constructor(props) {
    super(props);
    this.path = routeParam();
    this.canvasRef = (el) => { this.canvas = el; this.paint(); };
    this.state = { doc: 'licht', page: { licht: 0, toel: 1 }, marking: true, size: 15, zoom: 100, font: 'sans', open: 'color',
      tool: 'hl', color: 'geel', ink: {}, drawing: null, saved: true, marks: { 'licht:0:0:1': 'hl:geel', 'licht:0:1:0': 'ul', 'licht:0:1:1': 'hl:blauw', 'toel:1:0:2': 'hl:groen' } };
    if (this.path || library.desktop) Object.assign(this.state, { doc: ME, page: { [ME]: 0 }, marks: {}, open: null, loading: !!this.path, fileError: '', fileTitle: '', rev: 0 });
  }
  componentDidMount() {
    if (!this.path) return;
    const ext = this.path.split('.').pop().toLowerCase();
    this.kind = ext === 'epub' ? 'EPUB' : 'PDF';
    readBytes(this.path).then(async (bytes) => {
      if (this.kind === 'PDF') {
        this.pdfBytes = new Uint8Array(bytes.slice(0));
        const pdf = await openPdf(bytes);
        this.pdf = pdf;
        const marks = {};
        Object.keys(pdf.marks).forEach((k) => { marks[ME + ':' + k] = pdf.marks[k]; });
        const ink = {};
        Object.keys(pdf.ink).forEach((p) => { ink[ME + ':' + p] = pdf.ink[p]; });
        this.setState({ loading: false, marks, ink, fileTitle: pdf.title || this.fileName() });
        this.extractAll();
      } else {
        const book = await openEpub(bytes);
        this.chapters = book.chapters;
        const saved = await readJson(this.path + '.marks.json');
        this.setState({ loading: false, fileTitle: book.title || this.fileName(), marks: (saved && saved.marks) || {}, ink: (saved && saved.ink) || {} });
      }
    }).catch((e) => this.setState({ loading: false, fileError: errorText(e) }));
  }
  componentWillUnmount() { this.gone = true; }
  fileName() { return this.path.split(/[\\/]/).pop().replace(/\.[^.]+$/, ''); }
  /** The text of every page, in the background, for search and for the list of marks. */
  async extractAll() {
    for (let i = 0; i < this.pdf.pages.length && !this.gone; i++) {
      if (!this.pdf.pages[i].sentences) this.pdf.pages[i].sentences = await pageSentences(this.pdf.doc, i);
      if (i % 8 === 7 || i === this.pdf.pages.length - 1) this.setState({ rev: this.state.rev + 1 });
    }
  }
  /** Draws the open PDF page on the canvas, when the page or the zoom changed. */
  paint() {
    if (!this.pdf || !this.canvas) return;
    const p = this.state.page[ME] || 0, width = Math.round(this.state.zoom * 6.8), key = p + ':' + width;
    if (this.painted === key && this.canvas.width) return;
    this.painted = key;
    const page = this.pdf.pages[p];
    this.scale = width / page.width;
    paintPage(this.pdf.doc, p, this.canvas, width).catch(() => {});
    if (!page.sentences) pageSentences(this.pdf.doc, p).then((list) => { page.sentences = list; this.setState({ rev: this.state.rev + 1 }); });
  }
  toPdf(pt) { const pg = this.pdf.pages[this.state.page[ME] || 0]; return [pg.x0 + pt[0] / this.scale, pg.y0 + pg.height - pt[1] / this.scale]; }
  toPx(pt) { const pg = this.pdf.pages[this.state.page[ME] || 0]; return [(pt[0] - pg.x0) * this.scale, (pg.y0 + pg.height - pt[1]) * this.scale]; }
  async save() {
    if (!this.path) { this.setState({ saved: true }); return; }
    this.setState({ saving: true });
    try {
      if (this.kind === 'PDF') {
        // Every page with a mark needs its sentences before the marks can be written.
        const marks = {};
        for (const k of Object.keys(this.state.marks)) {
          const [, p, a, i] = k.split(':');
          const page = this.pdf.pages[+p];
          if (page && !page.sentences) page.sentences = await pageSentences(this.pdf.doc, +p);
          marks[p + ':' + a + ':' + i] = this.state.marks[k];
        }
        const ink = {};
        Object.keys(this.state.ink).forEach((k) => { ink[+k.split(':')[1]] = this.state.ink[k]; });
        const out = await savePdf(this.pdfBytes, this.pdf.pages, marks, ink);
        await writeBytes(this.path, out);
        this.pdfBytes = out;
      } else {
        await writeJson(this.path + '.marks.json', { boek: this.fileName(), marks: this.state.marks, ink: this.state.ink, app: 'Asset Manager' });
      }
      this.setState({ saved: true, saving: false, saveError: '' });
    } catch (e) {
      this.setState({ saving: false, saveError: 'Opslaan lukte niet: ' + errorText(e) });
    }
  }
  fileDoc() {
    if (!this.path) return { id: ME, title: 'Geen document geopend', kind: 'PDF', pages: [{ title: 'Open een document', paras: [['Kies onder Bestand een PDF of EPUB uit de gekoppelde mappen, of open een ander bestand.']] }] };
    const title = this.state.fileTitle || this.fileName();
    if (this.state.loading || this.state.fileError) return { id: ME, title, kind: this.kind || 'PDF', pages: [{ title: this.state.fileError ? 'Openen lukte niet' : 'Laden…', paras: this.state.fileError ? [[this.state.fileError]] : [] }] };
    if (this.kind === 'EPUB') return { id: ME, title, kind: 'EPUB', pages: this.chapters };
    return { id: ME, title, kind: 'PDF', file: true, pages: this.pdf.pages.map((pg, i) => ({ title: 'Pagina ' + (i + 1), paras: pg.sentences ? [pg.sentences.map((x) => x.text)] : [] })) };
  }
  library() {
    if (this.path || library.desktop) return [this.fileDoc()];
    return [
      { id: 'licht', title: 'Licht en materiaal', kind: 'EPUB', pages: [
        { title: '1. Noorderlicht', paras: [
          ['Een atelier op het noorden krijgt de hele dag hetzelfde licht.', 'Er valt geen direct zonlicht binnen, dus er zijn geen harde schaduwen en geen verblinding op het werkblad.', 'Schilders en tekenaars kozen daarom eeuwenlang voor deze oriëntatie.'],
          ['De kleur van noorderlicht is koeler dan die van zuiderlicht.', 'Witte wanden ogen daardoor lichtgrijs, en warme materialen zoals eiken of baksteen worden juist belangrijker in de ruimte.'],
          ['Een daklicht op het noorden, zoals bij een sheddak, geeft het meest gelijkmatige licht.', 'De glasstrook staat dan schuin en kijkt weg van de zon.']
        ] },
        { title: '2. Materiaal onder licht', paras: [
          ['Materiaal leest pas goed bij strijklicht.', 'Licht dat bijna evenwijdig langs een wand valt, laat elke oneffenheid zien: de voeg in metselwerk, de draad van gezaagd hout, de korrel van een gietvloer.'],
          ['Geolied eiken krijgt na een paar jaar een honingkleur.', 'Onbehandeld eiken vergrijst buiten tot zilver.', 'Dezelfde soort hout geeft dus twee totaal verschillende ruimtes, afhankelijk van afwerking en licht.'],
          ['Het is verstandig om materialen altijd te bemonsteren op de plek zelf, op het tijdstip dat de ruimte het meest gebruikt wordt.']
        ] },
        { title: '3. Donker als ontwerpmiddel', paras: [
          ['Een gang die donkerder is dan de kamer erachter, maakt die kamer groter.', 'Het oog past zich aan op de donkere ruimte en ervaart de volgende ruimte daarna als lichter en ruimer.'],
          ['Een lage, donkere entree voor een hoge, lichte ruimte is daarom een van de oudste middelen in de architectuur.']
        ] }
      ] },
      { id: 'toel', title: 'DO toelichting Bloemendaal', kind: 'PDF', pages: [
        { title: 'Uitgangspunten', paras: [
          ['De woning heeft bouwjaar 1932 en is een gemeentelijk monument.', 'De voorgevel en de kap blijven ongewijzigd.', 'Alle ingrepen vinden plaats aan de achterzijde en in het interieur.']
        ] },
        { title: 'Constructie', paras: [
          ['De bestaande houten balklaag op de eerste verdieping is gecontroleerd door de constructeur.', 'De doorbuiging valt binnen de norm bij het huidige gebruik.', 'Voor de nieuwe badkamer is een extra raveling nodig onder de douchevloer.'],
          ['De nieuwe aanbouw krijgt een fundering op staal.', 'Het sonderingsrapport moet nog worden aangeleverd voordat de fundering definitief wordt berekend.']
        ] },
        { title: 'Installaties', paras: [
          ['De woning gaat van het gas af.', 'Een lucht-water warmtepomp komt in de berging, met vloerverwarming in de aanbouw en lage-temperatuurradiatoren in de bestaande kamers.'],
          ['Ventilatie volgt systeem C met vraaggestuurde afzuiging in keuken, badkamer en toilet.']
        ] }
      ] }
    ];
  }
  renderVals() {
    const s = this.state, lib = this.library();
    const doc = lib.find((d) => d.id === s.doc) || lib[0];
    const pi = s.page[doc.id] || 0, page = doc.pages[pi];
    const isPdf = doc.kind === 'PDF';
    const setPage = (p) => this.setState({ page: Object.assign({}, this.state.page, { [doc.id]: Math.max(0, Math.min(doc.pages.length - 1, p)) }) });
    const kindOf = (v) => (v === 'ul' ? 'ul' : v ? 'hl' : null);
    const colorOf = (v) => (typeof v === 'string' && v.indexOf('hl:') === 0 ? v.slice(3) : (v && v !== 'ul' ? 'geel' : 'none'));
    const COLORS = [['geel', 'Geel'], ['groen', 'Groen'], ['blauw', 'Blauw'], ['roze', 'Roze'], ['grijs', 'Grijs']];
    const inkKey = doc.id + ':' + pi;
    const pdfFile = !!doc.file && !!this.pdf;
    if (pdfFile) { this.scale = Math.round(s.zoom * 6.8) / this.pdf.pages[pi].width; setTimeout(() => this.paint(), 0); }
    const stored = (s.ink[inkKey] || []).map((st) => (pdfFile ? st.map((q) => this.toPx(q)) : st));
    const strokes = stored.concat(s.drawing ? [s.drawing] : []);
    const toD = (pts) => pts.length ? 'M' + pts.map((p) => p[0] + ' ' + p[1]).join(' L') + (pts.length === 1 ? ' l0.1 0' : '') : '';
    const at = (e) => { const r = e.currentTarget.ownerSVGElement ? e.currentTarget.ownerSVGElement.getBoundingClientRect() : e.currentTarget.getBoundingClientRect(); return [Math.round(e.clientX - r.left), Math.round(e.clientY - r.top)]; };
    const suggest = (q, entries, where) => {
      const n = (q || '').trim().toLowerCase(); if (n.length < 2) return [];
      const pre = entries.filter((e) => e[0].indexOf(n) === 0), mid = entries.filter((e) => e[0].indexOf(n) > 0);
      const by = (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]);
      return pre.sort(by).concat(mid.sort(by)).slice(0, 6).map((e) => ({ word: e[0], pre: e[0].indexOf(n) === 0 ? e[0].slice(0, n.length) : '', rest: e[0].indexOf(n) === 0 ? e[0].slice(n.length) : e[0], meta: e[1] + '× · ' + where(e) }));
    };
    if (this._vocabDoc !== doc.id + ':' + (s.rev || 0) + ':' + doc.pages.length) {
      const m = {};
      doc.pages.forEach((pg, p) => pg.paras.forEach((para) => para.forEach((t) => (t.toLowerCase().match(/[a-zà-ÿ0-9]{3,}/g) || []).forEach((w) => { if (!m[w]) m[w] = [w, 0, p]; m[w][1]++; }))));
      this._vocab = Object.keys(m).map((k) => m[k]); this._vocabDoc = doc.id + ':' + (s.rev || 0) + ':' + doc.pages.length;
    }
    const sugRaw = suggest(s.q, this._vocab, (e) => (isPdf ? 'pagina ' : 'hoofdstuk ') + (e[2] + 1));
    const sel = Math.min(s.sel || 0, Math.max(0, sugRaw.length - 1));
    const pickWord = (w) => { const e = this._vocab.find((v) => v[0] === w); this.setState({ q: w, sugOpen: false, sel: 0 }); if (e) setPage(e[2]); };
    const needle = (s.q || '').trim().toLowerCase().length >= 2 ? (s.q || '').trim().toLowerCase() : '';
    const pageHits = doc.pages.map((pg) => needle ? pg.paras.reduce((n, para) => n + para.filter((t) => t.toLowerCase().indexOf(needle) >= 0).length, 0) : 0);
    const hitCount = pageHits.reduce((a, b) => a + b, 0);
    const toggle = (key) => () => {
      const tool = this.state.tool;
      if (!tool || tool === 'pen') return;
      const m = Object.assign({}, this.state.marks);
      const want = tool === 'hl' ? 'hl:' + this.state.color : tool;
      if (tool === 'erase' || m[key] === want) delete m[key];
      else m[key] = want;
      this.setState({ marks: m, saved: false });
    };
    const pick = (t) => () => this.setState({ tool: this.state.tool === t ? null : t });
    const marks = [];
    doc.pages.forEach((pg, p) => pg.paras.forEach((para, a) => para.forEach((txt, i) => {
      const key = doc.id + ':' + p + ':' + a + ':' + i;
      if (s.marks[key]) marks.push({ text: txt, where: (kindOf(s.marks[key]) === 'ul' ? 'Onderstreept · ' : 'Gemarkeerd · ') + (isPdf ? 'Pagina ' : 'Hoofdstuk ') + (p + 1) + ' · ' + pg.title,
        go: () => { setPage(p); this.setState({ open: null }); }, removeLabel: 'Markering verwijderen',
        remove: () => { const m = Object.assign({}, this.state.marks); delete m[key]; this.setState({ marks: m, saved: false }); } });
    })));
    const art = isPdf
      ? { aw: Math.round(s.zoom * 6.8) + 'px', amh: Math.round(s.zoom * 8.8) + 'px', afs: (13 * s.zoom / 100).toFixed(1) + 'px' }
      : { aw: '680px', amh: '880px', afs: s.size + 'px' };
    const menu = (name) => () => this.setState({ open: this.state.open === name ? null : name });
    const sideShut = !!(this.state && this.state.sideShut);
    return {
      ...shell(this, 'lezen'),
      none: null,
      font: s.font,
      fontStack: s.font === 'mono' ? 'var(--font-mono)' : 'var(--font-sans)',
      setFont: (e) => this.setState({ font: e.target.value }),
      chapterWord: isPdf ? 'Pagina' : 'Hoofdstuk',
      chapterVal: String(pi),
      chapters: doc.pages.map((pg, i) => ({ value: String(i), label: pg.title })),
      thumbs: doc.pages.map((pg, i) => ({ n: String(i + 1), label: (isPdf ? 'Pagina ' : 'Hoofdstuk ') + (i + 1) + ': ' + pg.title, current: i === pi ? 'true' : 'false', go: () => setPage(i) })),
      setChapter: (e) => setPage(parseInt(e.target.value, 10) || 0),
      fileOpen: s.open === 'file' ? 'true' : 'false', showFile: s.open === 'file', toggleFile: menu('file'),
      marksOpen: s.open === 'marks' ? 'true' : 'false', showMarks: s.open === 'marks', toggleMarks: menu('marks'),
      fmt: doc.kind, docTitle: doc.title, isPdf: isPdf, ext: '.' + doc.kind.toLowerCase(),
      footLeft: (isPdf ? 'Pagina ' : 'Hoofdstuk ') + (pi + 1) + ' van ' + doc.pages.length,
      footRight: marks.length + (marks.length === 1 ? ' markering' : ' markeringen'),
      progressLabel: Math.round(((pi + 1) / doc.pages.length) * 100) + '% gelezen',
      saveState: s.saving ? 'Opslaan…' : s.saveError ? s.saveError : s.saved ? 'Opgeslagen' : 'Niet opgeslagen',
      save: () => this.save(),
      toolMark: s.tool === 'hl' ? 'true' : 'false', pickMark: pick('hl'),
      toolPen: s.tool === 'pen' ? 'true' : 'false', pickPen: pick('pen'),
      markColor: s.color,
      colorOpen: s.open === 'color' ? 'true' : 'false', showColor: s.open === 'color', toggleColor: menu('color'),
      colors: COLORS.map(([id, name]) => ({ id: id, label: name, current: id === s.color ? 'true' : 'false',
        pick: () => this.setState({ color: id, tool: 'hl', open: null }) })),
      inkD: strokes.map(toD).join(' '),
      penDown: (e) => { if (this.state.tool !== 'pen') return; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) {} this.setState({ drawing: [at(e)] }); },
      penMove: (e) => { const d = this.state.drawing; if (!d) return; const p = at(e), q = d[d.length - 1]; if (Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) < 2) return; this.setState({ drawing: d.concat([p]) }); },
      penUp: () => { const d = this.state.drawing; if (!d) return; const ink = Object.assign({}, this.state.ink); ink[inkKey] = (ink[inkKey] || []).concat([pdfFile ? d.map((q) => this.toPdf(q)) : d]); this.setState({ ink: ink, drawing: null, saved: false }); },
      inkErase: (e) => {
        if (this.state.tool !== 'erase') return;
        const p = at(e), list = (this.state.ink[inkKey] || []).slice();
        let best = -1, bd = 1e9;
        list.forEach((st, i) => st.forEach((q0) => { const q = pdfFile ? this.toPx(q0) : q0; const dd = Math.hypot(q[0] - p[0], q[1] - p[1]); if (dd < bd) { bd = dd; best = i; } }));
        if (best >= 0) { list.splice(best, 1); const ink = Object.assign({}, this.state.ink); ink[inkKey] = list; this.setState({ ink: ink, saved: false }); }
      },
      toolLine: s.tool === 'ul' ? 'true' : 'false', pickLine: pick('ul'),
      toolErase: s.tool === 'erase' ? 'true' : 'false', pickErase: pick('erase'),
      q: s.q || '',
      setQ: (e) => this.setState({ q: e.target.value, sugOpen: true, sel: 0 }),
      hitLabel: needle ? hitCount + (hitCount === 1 ? ' treffer' : ' treffers') : '',
      sugs: sugRaw.map((g, i) => ({ pre: g.pre, rest: g.rest, meta: g.meta, current: i === sel ? 'true' : 'false', pick: (ev) => { if (ev) ev.preventDefault(); pickWord(g.word); } })),
      showSug: !!s.sugOpen && sugRaw.length > 0,
      qBlur: () => this.setState({ sugOpen: false }),
      qKey: (e) => {
        const open = this.state.sugOpen && sugRaw.length > 0;
        if (open && e.key === 'ArrowDown') { e.preventDefault(); this.setState({ sel: (sel + 1) % sugRaw.length }); return; }
        if (open && e.key === 'ArrowUp') { e.preventDefault(); this.setState({ sel: (sel - 1 + sugRaw.length) % sugRaw.length }); return; }
        if (e.key === 'Escape') { this.setState({ sugOpen: false }); return; }
        if (open && e.key === 'Enter') { e.preventDefault(); pickWord(sugRaw[sel].word); return; }
        if (e.key !== 'Enter' || !needle) return;
        const n = doc.pages.length;
        for (let k = 1; k <= n; k++) { const p = (pi + k) % n; if (pageHits[p]) { setPage(p); break; } }
      },
      markHint: s.tool === 'hl' ? 'Klik op een zin om hem te markeren.' : s.tool === 'ul' ? 'Klik op een zin om hem te onderstrepen.' : s.tool === 'erase' ? 'Klik op een markering om hem weg te halen.' : 'Kies een gereedschap om te markeren.',
      pageLabel: (pi + 1) + ' / ' + doc.pages.length,
      prev: () => setPage(pi - 1), next: () => setPage(pi + 1),
      sizeLabel: isPdf ? s.zoom + '%' : s.size + ' px',
      smallerLabel: isPdf ? 'Uitzoomen' : 'Kleinere letter', biggerLabel: isPdf ? 'Inzoomen' : 'Grotere letter',
      smaller: () => isPdf ? this.setState({ zoom: Math.max(70, this.state.zoom - 10) }) : this.setState({ size: Math.max(12, this.state.size - 1) }),
      bigger: () => isPdf ? this.setState({ zoom: Math.min(150, this.state.zoom + 10) }) : this.setState({ size: Math.min(22, this.state.size + 1) }),
      docs: (this.path || library.desktop)
        ? library.documents(['pdf', 'epub']).slice().sort((a, b) => b.modified - a.modified).slice(0, 30).map((d) => ({ title: d.name, kind: d.ext.toUpperCase(),
          current: d.path === this.path ? 'true' : 'false', pick: () => { this.setState({ open: null }); location.hash = href('lezen', d.path); } }))
        : lib.map((d) => ({ title: d.title, kind: d.kind,
          current: d.id === doc.id ? 'true' : 'false', pick: () => this.setState({ doc: d.id, open: null }) })),
      openOther: async () => {
        this.setState({ open: null });
        if (!library.desktop) return;
        const { open } = await import('@tauri-apps/plugin-dialog');
        const f = await open({ multiple: false, filters: [{ name: 'PDF en EPUB', extensions: ['pdf', 'epub'] }] });
        if (typeof f === 'string') location.hash = href('lezen', f);
      },
      // A PDF from disk is drawn as it is, with the sentences as click areas on top.
      pdfFile, pad: pdfFile ? '0' : '72px 80px',
      pdfH: pdfFile ? Math.round(this.pdf.pages[pi].height * this.scale) + 'px' : '0',
      canvasRef: this.canvasRef,
      boxes: pdfFile && this.pdf.pages[pi].sentences ? this.pdf.pages[pi].sentences.map((x, i) => {
        const key = doc.id + ':' + pi + ':0:' + i;
        const rects = x.rects.map(([x1, y1, x2, y2]) => { const a = this.toPx([x1, y2]), b = this.toPx([x2, y1]); return { x: a[0], y: a[1], w: b[0] - a[0], h: b[1] - a[1] }; });
        return { rects, mark: kindOf(s.marks[key]) || 'none', color: colorOf(s.marks[key]), hit: needle && x.text.toLowerCase().indexOf(needle) >= 0 ? 'true' : 'false', toggle: toggle(key), label: x.text };
      }) : [],
      readerClass: s.tool === 'pen' ? 'tool-pen' : s.tool ? 'marking tool-' + (s.tool === 'hl' ? 'mark' : s.tool === 'ul' ? 'line' : 'erase') : '',
      aw: art.aw, amh: art.amh, afs: art.afs,
      pageTitle: page.title, pdfFolio: (pi + 1) + ' / ' + doc.pages.length,
      paras: page.paras.map((para, a) => ({ sents: para.map((txt, i) => {
        const key = doc.id + ':' + pi + ':' + a + ':' + i;
        return {
      text: txt + ' ', hit: needle && txt.toLowerCase().indexOf(needle) >= 0 ? 'true' : 'false', mark: kindOf(s.marks[key]) || 'none', color: colorOf(s.marks[key]), marked: s.marks[key] ? 'true' : 'false', toggle: toggle(key) };
      }) })),
      marks: marks, noMarks: marks.length === 0, markCount: String(marks.length)
    };
  }
}

export default Component;
