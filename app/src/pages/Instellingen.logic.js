// The logic of the "Instellingen — versie en gekoppelde mappen" screen, as in the Atelier app template (Instellingen.dc.html).
import { DCLogic } from '../dc/runtime';
import { shell } from '../library/shell';
import { appVersion, checkUpdate, errorText, installUpdate, isDesktop, pickFolder, scanFolder } from '../native';
import { saveText } from '../site/cad';
import { library } from '../library/store';

// In the desktop app the screen works on this computer: the installed version and its updates, and the folders the
// person linked, read from disk. In a browser it shows the template's example data.
const LINKS_KEY = 'asset-manager.linked-folders'; // the same key as library/store.ts
const now = () => 'vandaag ' + new Date().toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
function loadLinks() {
  try { const saved = JSON.parse(localStorage.getItem(LINKS_KEY) || '[]'); if (Array.isArray(saved)) return saved; } catch (e) { /* nothing saved */ }
  return [];
}
// The folder tree from disk, with the categories the person chose put back by their place in the tree.
function toNode(folder, cats, trail) {
  const node = { label: folder.label, n: folder.n };
  const t = trail.join('/');
  if (trail.length && t in cats) node.cat = cats[t];
  if (folder.kids.length) node.kids = folder.kids.map((k) => toNode(k, cats, trail.concat(k.label)));
  else if (folder.more) node.more = true; // deeper subfolders are read when the folder is opened
  return node;
}

class Component extends DCLogic {
  setState(patch, done) {
    super.setState(patch, done);
    if (this.desktop && patch && typeof patch === 'object' && 'links' in patch) {
      const keep = this.state.links.map((l) => ({ id: l.id, path: l.path, label: l.label, kind: l.kind, cats: l.cats || {} }));
      const text = JSON.stringify(keep);
      try { localStorage.setItem(LINKS_KEY, text); } catch (e) { /* storage unavailable */ }
      // The library follows the linked folders: read them again when a folder or a category changed.
      if (text !== this.lastLinks) { this.lastLinks = text; clearTimeout(this.reindex); this.reindex = setTimeout(() => library.refresh(), 600); }
    }
  }
  constructor(props) {
    super(props);
    this.state = {
      phase: 'available', step: 0, version: '1.4.2', checked: 'vandaag 19:21',
      newPath: '', newKind: '', pathError: false,
      open: { 1: true, '1/0': true }, sel: '1/0',
      links: [
        { id: 1, path: 'D:\\SynologyDrive\\00 Architectuur\\Projecten', label: 'Projecten', kind: 'Projecten', scanned: 'vandaag 18:02', status: 'Gekoppeld', kids: [
          { label: 'Woning Bloemendaal', kids: [
            { label: 'Tekeningen', cat: 'PDF-documenten', kids: [{ label: 'Schetsontwerp', n: 46 }, { label: 'Definitief ontwerp', n: 128 }] },
            { label: 'Vergunning', cat: 'PDF-documenten', n: 24 }, { label: 'Foto’s bestaande toestand', cat: 'Bronnen', n: 236 }, { label: 'Correspondentie', n: 58 }] },
          { label: 'Atelier Haarlem', n: 412 },
          { label: 'Kantoor Zandvoort', n: 380 }] },
        { id: 2, path: 'D:\\SynologyDrive\\00 Architectuur\\Bibliotheek', label: 'Bibliotheek', kind: '3D objecten', scanned: 'vandaag 18:02', status: 'Gekoppeld', kids: [
          { label: '3D objecten', n: 184 }, { label: 'Materialen', cat: 'Materialen', n: 96 }, { label: 'Texturen', cat: 'Materialen', n: 32 }] },
        { id: 3, path: 'D:\\SynologyDrive\\00 Architectuur\\fonts', label: 'fonts', kind: 'Bronnen', scanned: '10-12 15:20', status: 'Gekoppeld', n: 41 },
        { id: 4, path: '\\\\NAS\\Archief\\2019–2024', label: 'Archief 2019–2024', kind: 'Projecten', offline: true, scanned: '02-12 09:14', status: 'Niet bereikbaar', n: null }
      ]
    };
    this.timers = [];
    this.desktop = isDesktop();
    if (this.desktop) {
      const links = loadLinks().map((l) => Object.assign({}, l, { status: 'Scannen…', scanned: '—', n: null, kids: undefined }));
      Object.assign(this.state, { phase: 'checking', version: '…', newVersion: '', checked: '—', links: links,
        open: links.length ? { [links[0].id]: true } : {}, sel: links.length ? String(links[0].id) : '' });
    }
  }
  componentDidMount() {
    if (!this.desktop) return;
    appVersion().then((v) => this.setState({ version: v || '—' }));
    this.recheck();
    this.state.links.forEach((l) => this.scan(l.id));
  }
  recheck() {
    if (!this.desktop) { this.setState({ checked: 'zojuist' }); return; }
    this.setState({ phase: 'checking', checkError: '' });
    checkUpdate('stable')
      .then((u) => this.setState({ phase: u ? 'available' : 'current', newVersion: u ? u.version : '', checked: now() }))
      .catch((e) => this.setState({ phase: 'current', checked: now(), checkError: errorText(e) }));
  }
  componentWillUnmount() { this.timers.forEach(clearTimeout); }
  later(fn, ms) { this.timers.push(setTimeout(fn, ms)); }
  startUpdate() {
    if (this.desktop) {
      const version = this.state.newVersion;
      this.setState({ phase: 'updating', step: 1 });
      installUpdate(version).catch((e) => this.setState({ phase: 'available', checkError: 'Bijwerken lukte niet: ' + errorText(e) }));
      return;
    }
    const steps = ['Back-up van de database maken…', 'Versie 1.5.0 downloaden…', 'Installeren…', 'Database bijwerken…'];
    this.setState({ phase: 'updating', step: 0 });
    steps.forEach((_, i) => this.later(() => this.setState({ step: i }), i * 900));
    this.later(() => this.setState({ phase: 'done', version: '1.5.0', checked: 'zojuist' }), steps.length * 900 + 300);
  }
  scan(id) {
    if (this.desktop) {
      const link = this.state.links.find((l) => l.id === id);
      if (!link) return;
      const patch = (p) => this.setState({ links: this.state.links.map((l) => l.id === id ? Object.assign({}, l, p) : l) });
      patch({ status: 'Scannen…' });
      scanFolder(link.path).then((f) => {
        const node = toNode(f, link.cats || {}, []);
        patch({ status: 'Gekoppeld', offline: false, scanned: now(), n: node.n, kids: node.kids });
      }).catch(() => patch({ status: 'Niet bereikbaar', offline: true, scanned: now(), n: null, kids: undefined }));
      return;
    }
    this.setState({ links: this.state.links.map((l) => l.id === id ? Object.assign({}, l, { status: 'Scannen…' }) : l) });
    this.later(() => this.setState({ links: this.state.links.map((l) => l.id === id ? Object.assign({}, l, { status: l.offline ? 'Niet bereikbaar' : 'Gekoppeld', scanned: 'zojuist' }) : l) }), 1600);
  }
  /** Reads the subfolders of a folder that the first scan did not reach, so the tree goes as deep as the folders do. */
  loadMore(key) {
    const parts = key.split('/');
    const link = this.state.links.find((l) => String(l.id) === parts[0]);
    if (!link || !this.desktop) return;
    const names = []; let n = link;
    for (const i of parts.slice(1)) { n = n.kids && n.kids[+i]; if (!n) return; names.push(n.label); }
    const sep = link.path.includes('\\') ? '\\' : '/';
    const full = link.path.replace(/[\\/]+$/, '') + sep + names.join(sep);
    const set = (patch) => {
      const upd = (x, rest) => rest.length ? Object.assign({}, x, { kids: x.kids.map((k, i) => i === +rest[0] ? upd(k, rest.slice(1)) : k) }) : Object.assign({}, x, patch);
      this.setState({ links: this.state.links.map((l) => String(l.id) === parts[0] ? upd(l, parts.slice(1)) : l) });
    };
    scanFolder(full).then((f) => {
      const node = toNode(f, link.cats || {}, names);
      set({ kids: node.kids || [], more: false });
    }).catch(() => set({ more: false }));
  }
  /** Removes a linked folder from the app. The folder and its files stay on disk. */
  unlink(id) {
    const rest = this.state.links.filter((x) => x.id !== id);
    this.setState({ links: rest, confirmUnlink: null, sel: rest.length ? String(rest[0].id) : '' });
  }
  /** Sets the category of a folder. When a subfolder gets a category, the folders above it lose theirs: they only hold
   * the subfolders then, and a subfolder without its own category has none either. */
  setCat(key, cat) {
    const parts = key.split('/');
    const rest = parts.slice(1);
    const clearAbove = !!cat && rest.length > 0;
    const walkSet = (n, r, names) => {
      if (!r.length) return Object.assign({}, n, n.id !== undefined ? { kind: cat } : { cat: cat });
      const own = clearAbove ? (n.id !== undefined ? { kind: '' } : { cat: '' }) : {};
      const kids = n.kids.map((k, i) => (i === +r[0] ? walkSet(k, r.slice(1), names.concat(k.label)) : k));
      return Object.assign({}, n, own, { kids: kids });
    };
    const links = this.state.links.map((l) => {
      if (String(l.id) !== parts[0]) return l;
      const next = walkSet(l, rest, []);
      // Remember the choices by folder names, so they survive a new scan.
      const cats = Object.assign({}, l.cats || {});
      const names = []; let n = l;
      rest.forEach((i, d) => {
        n = n.kids[+i]; names.push(n.label);
        if (d < rest.length - 1 && clearAbove) cats[names.join('/')] = '';
      });
      if (names.length) cats[names.join('/')] = cat;
      return Object.assign(next, { cats: cats });
    });
    this.setState({ links: links });
  }
  cnt(n) {
    if (n.kids && n.kids.length) return n.kids.reduce((a, k) => a + (this.cnt(k) || 0), 0);
    return n.n == null ? null : n.n;
  }
  renderVals() {
    const s = this.state;
    const steps = ['Back-up van de database maken…', 'Versie 1.5.0 downloaden…', 'Installeren…', 'Database bijwerken…'];
    const fmt = (n) => n == null ? '—' : n.toLocaleString('nl-NL');
    // A new folder has no category: nothing in it is read until a category is chosen for it or for a subfolder.
    const cats = [{ value: '', label: 'Geen categorie' }].concat(['3D objecten', '2D objecten', 'Materialen', 'Projecten', 'PDF-documenten', 'Templates', 'Bronnen', 'Tools']);
    const total = s.links.reduce((a, l) => a + (this.cnt(l) || 0), 0);
    const rows = [];
    let selNode = null, selRoot = null, selTrail = [];
    const pick = (key, hasKids, isOpen, n) => () => {
      const o = Object.assign({}, this.state.open);
      if (hasKids) o[key] = key === this.state.sel ? !isOpen : true;
      this.setState({ sel: key, open: o, confirmUnlink: null });
      if (hasKids && o[key] && n.more && !n.kids) this.loadMore(key);
    };
    const walk = (nodes, depth, prefix, root, trail, pcat) => nodes.forEach((n, i) => {
      // A folder's own choice counts, also "no category"; otherwise it follows the folder above it.
      const cat = depth === 0 ? (n.kind || '') : n.cat !== undefined ? n.cat : (pcat || '');
      const key = depth === 0 ? String(n.id) : prefix + '/' + i;
      const hasKids = !!(n.kids && n.kids.length) || !!n.more, isOpen = !!s.open[key];
      const r = depth === 0 ? n : root, t = depth === 0 ? [] : trail.concat(n.label);
      if (key === s.sel) { selNode = n; selRoot = r; selTrail = t; }
      rows.push({ label: n.label, count: fmt(this.cnt(n)), title: n.label + ' · ' + fmt(this.cnt(n)) + ' bestanden',
        isRoot: depth === 0, isBranch: depth > 0 && hasKids, isLeaf: depth > 0 && !hasKids,
        cat: cat, cats: cats, catClass: !cat ? 'cat-select cat-none' : (n.cat || depth === 0) ? 'cat-select cat-own' : 'cat-select', catAria: 'Categorie voor ' + n.label,
        setCat: (e) => this.setCat(key, e && e.target ? e.target.value : e),
        hasKids: hasKids, chevron: isOpen ? 'chevron-down' : 'chevron-right',
        current: key === s.sel ? 'true' : 'false', expanded: hasKids ? (isOpen ? 'true' : 'false') : 'false',
        guides: Array.from({ length: depth }, (_, k) => k), pick: pick(key, hasKids, isOpen, n),
        unlinkAsk: depth === 0 && s.confirmUnlink !== n.id, unlinkConfirm: depth === 0 && s.confirmUnlink === n.id,
        askUnlink: () => this.setState({ confirmUnlink: n.id }),
        cancelUnlink: () => this.setState({ confirmUnlink: null }),
        unlink: () => this.unlink(n.id),
        menu: depth === 0 ? (e) => { e.preventDefault(); this.setState({ confirmUnlink: n.id, sel: key }); } : undefined,
        unlinkAria: 'Map ' + n.label + ' ontkoppelen' });
      if (hasKids && isOpen && n.kids) walk(n.kids, depth + 1, key, r, t, cat);
    });
    walk(s.links, 0, '', null, [], null);
    if (!selNode) { selNode = s.links[0] || { label: 'Geen mappen', kids: [] }; selRoot = s.links[0] || null; selTrail = []; }
    const selKey = s.sel;
    const isRoot = !!selRoot && selNode === selRoot;
    const c = this.cnt(selNode);
    const kidsSel = selNode.kids || [];
    const sideShut = !!(this.state && this.state.sideShut);
    return {
      ...shell(this, 'instellingen'),
      rows: rows,
      selPath: selRoot ? [selRoot.path].concat(selTrail).join('\\') : '',
      selLabel: selNode.label,
      selMeta: isRoot
        ? [selRoot.kind, selRoot.status, fmt(c) + ' bestanden', 'gescand ' + selRoot.scanned].join(' · ')
        : [fmt(c) + ' bestanden', kidsSel.length ? kidsSel.length + (kidsSel.length === 1 ? ' submap' : ' submappen') : 'geen submappen'].join(' · '),
      selIsRoot: isRoot,
      rescanSel: () => selRoot && this.scan(selRoot.id),
      unlinkSel: () => selRoot && this.unlink(selRoot.id),
      hasTiles: kidsSel.length > 0, noTiles: kidsSel.length === 0,
      leafNote: selRoot && selRoot.status === 'Niet bereikbaar' && isRoot
        ? 'Deze map is nu niet bereikbaar. Controleer of de NAS aan staat en of het pad nog klopt, en scan daarna opnieuw.'
        : 'Deze map heeft geen submappen. De ' + fmt(c) + ' bestanden staan direct in de map.',
      tiles: kidsSel.map((k, i) => {
        const key = selKey + '/' + i, kc = this.cnt(k);
        return {
      label: k.label, count: fmt(kc) + ' bestanden', aria: k.label + ', ' + fmt(kc) + ' bestanden',
          pick: () => { const o = Object.assign({}, this.state.open); o[selKey] = true; if (k.kids && k.kids.length) o[key] = true; this.setState({ sel: key, open: o }); } };
      }),
      yes: true, none: null,
      checkedLabel: 'Laatst gecontroleerd ' + s.checked,
      installed: s.version,
      versionRows: [['Geïnstalleerde versie', s.version], ['Uitgebracht', s.version === '1.5.0' ? '10 december 2026' : '28 november 2026'], ['Kanaal', 'Stabiel'], ['Platform', 'Windows 11, 64-bit']],
      showAvailable: s.phase === 'available', showUpdating: s.phase === 'updating', showDone: s.phase === 'done' || s.phase === 'current' || s.phase === 'checking',
      progress: this.desktop ? '50%' : Math.round(((s.step + 1) / steps.length) * 100) + '%',
      updateStep: this.desktop ? 'Downloaden en installeren. De app start daarna opnieuw.' : steps[s.step],
      startUpdate: () => this.startUpdate(),
      recheck: () => this.recheck(),
      newVersion: this.desktop ? s.newVersion : '1.5.0',
      doneEyebrow: s.phase === 'checking' ? 'Controleren' : 'Actueel',
      doneTitle: s.phase === 'checking' ? 'Zoeken naar updates…' : s.phase === 'current' ? 'Asset Manager is actueel' : 'Asset Manager is bijgewerkt',
      hasCheckError: !!s.checkError, checkError: s.checkError,
      rescanAll: () => this.state.links.forEach((l) => this.scan(l.id)),
      backup: () => saveText('Asset Manager instellingen.json', JSON.stringify({
        gekoppeldeMappen: this.state.links.map((l) => ({ pad: l.path, categorie: l.kind, submappen: l.cats || {} })),
        snelkoppelingen: JSON.parse(localStorage.getItem('asset-manager.tools') || '[]')
      }, null, 2)).catch(() => {}),
      linkSummary: s.links.length + ' mappen · ' + fmt(total) + ' bestanden',
      newPath: s.newPath, newKind: s.newKind, pathError: s.pathError,
      kinds: cats,
      typePath: (e) => this.setState({ newPath: e && e.target ? e.target.value : e, pathError: false }),
      pickKind: (e) => this.setState({ newKind: e && e.target ? e.target.value : e }),
      addLink: async (e) => {
        if (e && e.type === 'keydown' && e.key !== 'Enter') return;
        let p = (this.state.newPath || '').trim();
        if (!p && this.desktop) p = (await pickFolder()) || '';
        if (!p) { if (!this.desktop) this.setState({ pathError: true }); return; }
        if (this.desktop) {
          const id = Date.now();
          const label = p.split(/[\\/]/).filter(Boolean).pop() || p;
          this.setState({ newPath: '', pathError: false, sel: String(id), open: Object.assign({}, this.state.open, { [id]: true }),
            links: this.state.links.concat({ id: id, path: p, label: label, kind: this.state.newKind, cats: {}, n: null, scanned: '—', status: 'Scannen…' }) });
          this.scan(id);
          return;
        }
        const id = Date.now();
        const label = p.split(/[\\/]/).filter(Boolean).pop() || p;
        this.setState({ newPath: '', sel: String(id), links: this.state.links.concat({ id: id, path: p, label: label, kind: this.state.newKind, n: null, scanned: '—', status: 'Scannen…' }) });
        this.later(() => this.setState({ links: this.state.links.map((l) => l.id === id ? Object.assign({}, l, { n: 57, scanned: 'zojuist', status: 'Gekoppeld' }) : l) }), 1800);
      },
      dbRows: this.desktop
        ? [['Gekoppelde mappen', String(s.links.length)], ['Bestanden', fmt(total)], ['Bereikbaar', s.links.filter((l) => !l.offline).length + ' van ' + s.links.length], ['Instellingen', 'op deze computer']]
        : [['Bestand', 'assetmanager.db'], ['Grootte', '48 MB'], ['Records', fmt(total)], ['Laatste back-up', s.phase === 'done' ? 'zojuist, voor de update' : '9 december 2026, 23:00']]
    };
  }
}

export default Component;
