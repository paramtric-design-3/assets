// The logic of the "Documenteditor — .docx bewerken" screen, as in the Atelier app template (Editor.dc.html).
import { DCLogic } from '../dc/runtime';
import { shell } from '../library/shell';
import { library } from '../library/store';
import { readBytes, writeBytes, join, errorText } from '../library/files';
import { reveal } from '../library/actions';
import { readDocx, writeDocx, paginate } from '../library/docx';
import { routeParam, href } from '../router';

const stemOf = (p) => (p.split(/[\\/]/).pop() || '').replace(/\.docx$/i, '');
const dirOf = (p) => p.slice(0, Math.max(p.lastIndexOf('/'), p.lastIndexOf('\\')));
const safeName = (t) => (t || 'Naamloos document').replace(/[<>:"/\\|?*\u0000-\u001f]/g, '').trim() || 'Naamloos document';

class Component extends DCLogic {
  constructor(props) {
    super(props);
    this.path = routeParam();
    // Without a file and outside the desktop app the screen shows the template's example text.
    this.docMode = !!this.path || library.desktop;
    this.lossy = [];
    this.state = this.docMode
      ? { title: this.path ? stemOf(this.path) : 'Naamloos document', font: 'sans', size: '11', block: 'p', saved: true, fileOpen: false, pages: 1, current: 1, loading: !!this.path, msg: '' }
      : { title: 'Projectomschrijving Bloemendaal', font: 'sans', size: '11', block: 'p', saved: true, fileOpen: false, pages: 2, current: 1 };
    this.onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) { e.preventDefault(); this.save(); }
    };
  }
  componentDidMount() {
    window.addEventListener('keydown', this.onKey);
    if (!this.docMode) return;
    if (!this.path) { this.fill(['<p><br></p>']); return; }
      readBytes(this.path).then(readDocx).then((doc) => {
        if (this.gone) return;
        this.lossy = doc.lossy;
        const sample = document.getElementById('page-1');
        const pages = sample ? paginate(doc.html, sample) : [doc.html];
        this.setState({ pages: pages.length, loading: false, msg: doc.lossy.length ? 'Dit document bevat ' + doc.lossy.join(' en ') + '. Die worden niet bewerkt; opslaan maakt een kopie.' : '' });
        this.fill(pages);
      }).catch((e) => { if (!this.gone) this.setState({ loading: false, msg: 'Openen lukt niet: ' + errorText(e) }); });
  }
  componentWillUnmount() { this.gone = true; window.removeEventListener('keydown', this.onKey); }
  /** Puts the HTML of each page into its page element, once React has drawn them. */
  fill(pages, from = 1, tries = 0) {
    const last = document.getElementById('page-' + (pages.length + from - 1));
    if (!last && tries < 40) { requestAnimationFrame(() => this.fill(pages, from, tries + 1)); return; }
    pages.forEach((html, i) => { const el = document.getElementById('page-' + (i + from)); if (el) el.innerHTML = html; });
  }
  pageEls() { return Array.from(document.querySelectorAll('.p-editor .page')); }
  async bytes() {
    return writeDocx(this.pageEls(), { title: this.state.title, font: this.state.font === 'mono' ? 'Consolas' : 'Arial', sizePt: Number(this.state.size) });
  }
  async save(asCopy) {
    this.setState({ fileOpen: false });
    if (!this.docMode) { this.setState({ saved: true }); return; }
    try {
      const out = await this.bytes();
      const name = safeName(this.state.title) + '.docx';
      let target = this.path;
      if (target && !asCopy) {
        if (stemOf(target) !== safeName(this.state.title)) target = join(dirOf(target), name);
        else if (this.lossy.length) target = join(dirOf(target), safeName(this.state.title) + ' (bewerkt).docx');
      }
      if (!target || asCopy) {
        if (!library.desktop) { this.download(out, name); return; }
        const { save } = await import('@tauri-apps/plugin-dialog');
        const f = await save({ defaultPath: this.path ? join(dirOf(this.path), name) : name, filters: [{ name: 'Word-document', extensions: ['docx'] }] });
        if (typeof f !== 'string') return;
        target = /\.docx$/i.test(f) ? f : f + '.docx';
      }
      await writeBytes(target, out);
      const moved = target !== this.path;
      if (moved) {
        this.path = target; this.lossy = [];
        history.replaceState(null, '', href('bewerken', target));
        library.refresh();
      }
      this.setState({ saved: true, title: stemOf(target), msg: moved ? 'Opgeslagen als ' + stemOf(target) + '.docx.' : '' });
    } catch (e) {
      this.setState({ msg: 'Opslaan lukt niet: ' + errorText(e) });
    }
  }
  download(bytes, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }));
    a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  scrollTo(n) {
    setTimeout(() => {
      try { const el = document.getElementById('page-' + n); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (err) {}
    }, 30);
  }
  renderVals() {
    const s = this.state;
    const run = (name, arg) => (e) => {
      if (e && e.preventDefault) e.preventDefault();
      try { document.execCommand(name, false, arg); } catch (err) {}
      if (name !== 'copy') this.setState({ saved: false });
    };
    const go = (n) => { const p = Math.max(1, Math.min(this.state.pages, n)); this.setState({ current: p }); this.scrollTo(p); };
    const thumbs = [];
    for (let n = 1; n <= s.pages; n++) thumbs.push({ n: String(n), label: 'Pagina ' + n, current: n === s.current ? 'true' : 'false', filled: this.docMode ? !s.loading : n <= 2, go: () => go(n) });
    const extraPages = [], docPages = [];
    if (this.docMode) for (let n = 1; n <= s.pages; n++) docPages.push({ id: 'page-' + n, label: 'Documenttekst pagina ' + n });
    for (let n = 3; n <= s.pages && !this.docMode; n++) extraPages.push({ id: 'page-' + n, label: 'Documenttekst pagina ' + n });
    const sideShut = !!(this.state && this.state.sideShut);
    const suggest = (q, entries, where) => {
      const n = (q || '').trim().toLowerCase(); if (n.length < 2) return [];
      const pre = entries.filter((e) => e[0].indexOf(n) === 0), mid = entries.filter((e) => e[0].indexOf(n) > 0);
      const by = (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]);
      return pre.sort(by).concat(mid.sort(by)).slice(0, 6).map((e) => ({ word: e[0], pre: e[0].indexOf(n) === 0 ? e[0].slice(0, n.length) : '', rest: e[0].indexOf(n) === 0 ? e[0].slice(n.length) : e[0], meta: e[1] + '× · ' + where(e) }));
    };
    const vocab = () => {
      const m = {};
      try { document.querySelectorAll('.page').forEach((el, p) => (el.innerText.toLowerCase().match(/[a-zà-ÿ0-9]{3,}/g) || []).forEach((w) => { if (!m[w]) m[w] = [w, 0, p]; m[w][1]++; })); } catch (err) {}
      return Object.keys(m).map((k) => m[k]);
    };
    const findWord = (q, back) => { try { if (!window.find(q, false, back, true)) { window.getSelection().removeAllRanges(); window.find(q, false, back, true); } } catch (err) {} };
    const countHits = (q) => {
      const n = (q || '').trim().toLowerCase(); if (n.length < 2) return 0;
      let c = 0; try { document.querySelectorAll('.page').forEach((el) => { c += el.innerText.toLowerCase().split(n).length - 1; }); } catch (err) {}
      return c;
    };
    const sugRaw = suggest(s.q, s.sugList || [], (e) => 'pagina ' + (e[2] + 1));
    const sel = Math.min(s.sel || 0, Math.max(0, sugRaw.length - 1));
    const pickWord = (w) => { this.setState({ q: w, hits: countHits(w), sugOpen: false, sel: 0 }); setTimeout(() => findWord(w, false), 0); };
    return {
      ...shell(this, 'bewerken'),
      q: s.q || '',
      setQ: (e) => { const q = e.target.value; this.setState({ q: q, hits: countHits(q), sugList: vocab(), sugOpen: true, sel: 0 }); },
      hitLabel: (s.q || '').trim().length >= 2 ? (s.hits || 0) + ((s.hits || 0) === 1 ? ' treffer' : ' treffers') : '',
      sugs: sugRaw.map((g, i) => ({ pre: g.pre, rest: g.rest, meta: g.meta, current: i === sel ? 'true' : 'false', pick: (ev) => { if (ev) ev.preventDefault(); pickWord(g.word); } })),
      showSug: !!s.sugOpen && sugRaw.length > 0,
      qBlur: () => this.setState({ sugOpen: false }),
      qKey: (e) => {
        const open = this.state.sugOpen && sugRaw.length > 0;
        if (open && e.key === 'ArrowDown') { e.preventDefault(); this.setState({ sel: (sel + 1) % sugRaw.length }); return; }
        if (open && e.key === 'ArrowUp') { e.preventDefault(); this.setState({ sel: (sel - 1 + sugRaw.length) % sugRaw.length }); return; }
        if (e.key === 'Escape') { this.setState({ sugOpen: false }); return; }
        if (e.key !== 'Enter') return; e.preventDefault();
        if (open) { pickWord(sugRaw[sel].word); return; }
        const q = (this.state.q || '').trim(); if (q.length >= 2) findWord(q, e.shiftKey);
      },
      none: null,
      thumbs: thumbs,
      extraPages: extraPages,
      docMode: this.docMode, docPages: docPages, template: !this.docMode,
      msg: s.loading ? 'Document wordt geopend…' : s.msg || '',
      recent: this.docMode ? library.documents(['docx']).slice().sort((a, b) => b.modified - a.modified).slice(0, 12).map((d) => ({
        title: d.name, current: d.path === this.path ? 'true' : 'false',
        pick: () => { this.setState({ fileOpen: false }); if (d.path !== this.path) location.hash = href('bewerken', d.path); } })) : [],
      showRecent: this.docMode && library.documents(['docx']).length > 0,
      newDoc: () => {
        this.setState({ fileOpen: false });
        if (this.path) { location.hash = href('bewerken'); return; }
        this.lossy = []; this.pageEls().forEach((el) => { el.innerHTML = ''; });
        this.setState({ pages: 1, current: 1, title: 'Naamloos document', saved: true, msg: '' });
        this.fill(['<p><br></p>']);
      },
      openOther: async () => {
        this.setState({ fileOpen: false });
        if (!library.desktop) return;
        const { open } = await import('@tauri-apps/plugin-dialog');
        const f = await open({ multiple: false, filters: [{ name: 'Word-document', extensions: ['docx'] }] });
        if (typeof f === 'string') location.hash = href('bewerken', f);
      },
      canOpen: library.desktop,
      saveCopy: () => this.save(true),
      copyLabel: library.desktop ? 'Opslaan als…' : 'Downloaden als .docx',
      exportPdf: () => { this.setState({ fileOpen: false }); setTimeout(() => window.print(), 50); },
      showReveal: !!this.path && library.desktop,
      revealFile: () => { this.setState({ fileOpen: false }); reveal(this.path); },
      pageLabel: 'Pagina ' + s.current + '/' + s.pages,
      prevPage: () => go(this.state.current - 1),
      nextPage: () => go(this.state.current + 1),
      addPage: () => {
        const n = this.state.pages + 1; this.setState({ pages: n, current: n, saved: false }); this.scrollTo(n);
        if (this.docMode) this.fill(['<p><br></p>'], n);
      },
      onScroll: (e) => {
        const box = e.currentTarget; if (!box) return;
        const top = box.getBoundingClientRect().top + 80;
        let cur = 1;
        box.querySelectorAll('.page').forEach((el, i) => { if (el.getBoundingClientRect().top <= top) cur = i + 1; });
        if (cur !== this.state.current) this.setState({ current: cur });
      },
      title: s.title,
      typeTitle: (e) => this.setState({ title: e.target.value, saved: false }),
      saveState: s.saved ? 'Alle wijzigingen opgeslagen' : 'Niet opgeslagen',
      save: () => this.save(),
      dirty: () => { if (this.state.saved) this.setState({ saved: false }); },
      fileOpen: s.fileOpen ? 'true' : 'false', showFile: s.fileOpen,
      toggleFile: () => this.setState({ fileOpen: !this.state.fileOpen }),
      closeFile: () => this.setState({ fileOpen: false }),
      cmd: {
        undo: run('undo'), redo: run('redo'), cut: run('cut'), copy: run('copy'),
        bold: run('bold'), italic: run('italic'), underline: run('underline'),
        highlight: run('hiliteColor', 'rgba(22,22,21,0.14)'),
        list: run('insertUnorderedList'), left: run('justifyLeft'), center: run('justifyCenter')
      },
      block: s.block,
      setBlock: (e) => { const v = e.target.value; this.setState({ block: v, saved: false }); try { document.execCommand('formatBlock', false, v); } catch (err) {} },
      font: s.font, setFont: (e) => this.setState({ font: e.target.value, saved: false }),
      size: s.size, setSize: (e) => this.setState({ size: e.target.value, saved: false }),
      fontStack: s.font === 'mono' ? 'var(--font-mono)' : 'var(--font-sans)',
      sizePx: Math.round(Number(s.size) * 1.333) + 'px'
    };
  }
}

export default Component;
