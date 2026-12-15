// The logic of the "Tools — snelkoppelingen naar websites en programma's" screen, as in the Atelier app template (Tools.dc.html).
import { DCLogic } from '../dc/runtime';
import { shell } from '../library/shell';
import { errorText, openTarget } from '../native';

// The shortcuts are kept on this computer and survive a restart.
const KEY = 'asset-manager.tools';
function loadTools(fallback) {
  try { const saved = JSON.parse(localStorage.getItem(KEY) || 'null'); if (Array.isArray(saved)) return saved; } catch (e) { /* no saved shortcuts */ }
  return fallback;
}

class Component extends DCLogic {
  setState(patch, done) {
    super.setState(patch, done);
    if (patch && typeof patch === 'object' && 'tools' in patch) {
      try { localStorage.setItem(KEY, JSON.stringify(this.state.tools)); } catch (e) { /* storage unavailable */ }
    }
  }
  constructor(props) {
    super(props);
    this.state = {
      mode: 'detail', sel: 1, edit: null, notice: '',
      fName: '', fKind: 'app', fTarget: '', error: '',
      tools: [
        { id: 1, name: 'Rhino 8', kind: 'app', target: 'C:\\Program Files\\Rhino 8\\System\\Rhino.exe' },
        { id: 2, name: 'AutoCAD', kind: 'app', target: 'C:\\Program Files\\Autodesk\\AutoCAD 2026\\acad.exe' },
        { id: 3, name: 'Omgevingsloket', kind: 'web', target: 'https://omgevingswet.overheid.nl' },
        { id: 4, name: 'Kadaster', kind: 'web', target: 'https://www.kadaster.nl' },
        { id: 5, name: 'Ruimtelijke plannen', kind: 'web', target: 'https://www.ruimtelijkeplannen.nl' }
      ]
    };
    this.state.tools = loadTools(this.state.tools);
    this.state.sel = this.state.tools.length ? this.state.tools[0].id : null;
  }
  renderVals() {
    const s = this.state;
    const sel = s.tools.find((t) => t.id === s.sel) || null;
    const web = s.fKind === 'web';
    const startForm = (t) => this.setState({ mode: 'form', edit: t ? t.id : null, fName: t ? t.name : '', fKind: t ? t.kind : 'app', fTarget: t ? t.target : '', error: '', notice: '' });
    const submit = (e) => {
      if (e && e.preventDefault) e.preventDefault();
      const st = this.state, name = (st.fName || '').trim(), target = (st.fTarget || '').trim();
      if (!name) { this.setState({ error: 'Geef de knop een naam.' }); return; }
      if (!target) { this.setState({ error: st.fKind === 'web' ? 'Vul het webadres in.' : 'Vul het pad naar het programma in.' }); return; }
      if (st.fKind === 'web' && !/^https?:\/\//i.test(target)) { this.setState({ error: 'Een webadres begint met https://' }); return; }
      if (st.fKind === 'app' && !/\.(exe|lnk|bat|app)$/i.test(target)) { this.setState({ error: 'Kies een programmabestand, bijvoorbeeld een .exe.' }); return; }
      if (st.edit) {
        this.setState({ mode: 'detail', sel: st.edit, tools: st.tools.map((t) => t.id === st.edit ? Object.assign({}, t, { name: name, kind: st.fKind, target: target }) : t) });
      } else {
        const id = Date.now();
        this.setState({ mode: 'detail', sel: id, tools: st.tools.concat({ id: id, name: name, kind: st.fKind, target: target }) });
      }
    };
    const sideShut = !!(this.state && this.state.sideShut);
    return {
      ...shell(this, 'tools'),
      none: null,
      countLabel: s.tools.length + ' snelkoppelingen naar websites en programma\u2019s',
      tiles: s.tools.map((t) => ({
        name: t.name, kind: t.kind === 'web' ? 'Website' : 'Programma', isWeb: t.kind === 'web', isApp: t.kind !== 'web',
        pressed: s.mode === 'detail' && t.id === s.sel ? 'true' : 'false',
        pick: () => this.setState({ mode: 'detail', sel: t.id, notice: '' })
      })),
      addPressed: s.mode === 'form' && !s.edit ? 'true' : 'false',
      startAdd: () => startForm(null),
      showDetail: s.mode === 'detail' && !!sel, showForm: s.mode === 'form',
      sel: sel ? { name: sel.name, kindLong: sel.kind === 'web' ? 'Website, opent in de browser' : 'Programma op deze computer', target: sel.target, openLabel: sel.kind === 'web' ? 'Openen in browser' : 'Programma starten' } : { name: '', kindLong: '', target: '', openLabel: '' },
      openSel: () => {
        if (!sel) return;
        this.setState({ notice: sel.kind === 'web' ? sel.name + ' wordt geopend in de browser.' : sel.name + ' wordt gestart.' });
        openTarget(sel.target).catch((e) => this.setState({ notice: sel.name + ' kon niet worden geopend: ' + errorText(e) }));
      },
      editSel: () => startForm(sel),
      moveUp: () => {
        const arr = this.state.tools.slice(), i = arr.findIndex((t) => t.id === this.state.sel);
        if (i > 0) { const x = arr[i]; arr[i] = arr[i - 1]; arr[i - 1] = x; this.setState({ tools: arr }); }
      },
      removeSel: () => {
        const rest = this.state.tools.filter((t) => t.id !== this.state.sel);
        this.setState({ tools: rest, sel: rest.length ? rest[0].id : null, notice: '' });
      },
      hasNotice: !!s.notice, notice: s.notice,
      formTitle: s.edit ? 'Knop bewerken' : 'Nieuwe knop',
      submitLabel: s.edit ? 'Opslaan' : 'Knop toevoegen',
      fName: s.fName, fTarget: s.fTarget,
      typeName: (e) => this.setState({ fName: e.target.value, error: '' }),
      typeTarget: (e) => this.setState({ fTarget: e.target.value, error: '' }),
      webPressed: web ? 'true' : 'false', appPressed: web ? 'false' : 'true',
      pickWeb: () => this.setState({ fKind: 'web', error: '' }),
      pickApp: () => this.setState({ fKind: 'app', error: '' }),
      targetLabel: web ? 'Webadres' : 'Pad naar het programma',
      targetPlaceholder: web ? 'https://' : 'C:\\Program Files\\…\\programma.exe',
      targetHint: web ? 'Opent in je standaardbrowser.' : 'Een .exe of een snelkoppeling (.lnk) op deze computer.',
      hasError: !!s.error, error: s.error,
      submit: submit,
      cancel: () => this.setState({ mode: 'detail', error: '' })
    };
  }
}

export default Component;
