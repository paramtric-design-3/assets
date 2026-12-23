// The logic of the "Tools — snelkoppelingen naar websites en programma's" screen, as in the Atelier app template (Tools.dc.html).
import { DCLogic } from '../dc/runtime';
import { shell } from '../library/shell';
import { errorText, openTarget } from '../native';

// The shortcuts are kept on this computer and survive a restart. Version 2 groups them by phase and task;
// shortcuts made with the earlier screen are kept under Extra.
const KEY = 'asset-manager.tools.v2';
const OLD_KEY = 'asset-manager.tools';
function loadSaved() {
  try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v && Array.isArray(v.tools) && Array.isArray(v.sections)) return v; } catch (e) { /* nothing saved */ }
  return null;
}
function loadOld() {
  try { const v = JSON.parse(localStorage.getItem(OLD_KEY) || 'null'); if (Array.isArray(v)) return v; } catch (e) { /* nothing saved */ }
  return [];
}

class Component extends DCLogic {
  setState(patch, done) {
    super.setState(patch, done);
    if (patch && typeof patch === 'object' && ('tools' in patch || 'sections' in patch)) {
      try { localStorage.setItem(KEY, JSON.stringify({ sections: this.state.sections, tools: this.state.tools })); } catch (e) { /* storage unavailable */ }
    }
  }
  constructor(props) {
    super(props);
    const RHINO = 'C:\\Program Files\\Rhino 8\\System\\Rhino.exe';
    let n = 0;
    const t = (section, task, name, kind, target) => ({ id: ++n, section: section, task: task, name: name, kind: kind, target: target });
    this.state = {
      mode: 'use', view: 'detail', sel: null, edit: null, notice: '',
      fSection: 'Orientatie', fTask: '', fName: '', fKind: 'web', fTarget: '', error: '',
      sections: ['Orientatie', 'Locatie onderzoek', 'Uitwerking', 'Extra'],
      tools: [
        t('Orientatie', 'Moodboard', 'VisionOS', 'web', ''),
        t('Orientatie', 'Moodboard', 'Cosmos', 'web', 'https://www.cosmos.so'),
        t('Orientatie', 'Lidar', 'Scaniverse', 'web', 'https://scaniverse.com'),
        t('Orientatie', 'Lidar', 'Rhino', 'app', RHINO),
        t('Orientatie', 'Programma', 'Auto PLG', 'web', ''),
        t('Locatie onderzoek', 'Kaarten', 'Gridded Maps', 'web', 'https://maps.gridded.pro'),
        t('Locatie onderzoek', 'Locatie', 'PDOK', 'web', 'https://app.pdok.nl/viewer/'),
        t('Locatie onderzoek', 'Locatie', 'BAG', 'web', 'https://bagviewer.kadaster.nl'),
        t('Locatie onderzoek', 'Grond samples', 'BROloket', 'web', 'https://www.broloket.nl'),
        t('Locatie onderzoek', 'Zonnestudie', 'Rhino', 'app', RHINO),
        t('Locatie onderzoek', 'Zonnestudie', 'Ladybug', 'web', 'https://www.ladybug.tools/ladybug.html'),
        t('Locatie onderzoek', 'Windstudie', 'Rhino', 'app', RHINO),
        t('Locatie onderzoek', 'Windstudie', 'Honeybee', 'web', 'https://www.ladybug.tools/honeybee.html'),
        t('Uitwerking', 'Referentie details', 'SBR', 'web', 'https://www.briswarenhuis.nl'),
        t('Uitwerking', 'Rc-waardes', 'Ubakus', 'web', 'https://www.ubakus.de/u-wert-rechner/'),
        t('Extra', 'Palletjes', 'Huemint', 'web', 'https://huemint.com'),
        t('Extra', 'Converter', 'Fileworld', 'web', 'https://fileworld.co/en/convert')
      ]
    };
    const saved = loadSaved();
    if (saved) { this.state.sections = saved.sections; this.state.tools = saved.tools; }
    else {
      // First start with this screen: keep the person's own shortcuts from before, under Extra.
      const known = this.state.tools.map((x) => x.target.toLowerCase());
      loadOld().filter((o) => o && o.target && known.indexOf(String(o.target).toLowerCase()) < 0 && !/omgevingswet|kadaster\.nl|ruimtelijkeplannen|acad\.exe/i.test(o.target))
        .forEach((o, i) => this.state.tools.push({ id: 1000 + i, section: 'Extra', task: 'Eigen', name: o.name, kind: o.kind === 'web' ? 'web' : 'app', target: o.target }));
    }
  }
  open(tool) {
    if (!tool.target) { this.startForm(tool); return; }
    this.setState({ notice: tool.kind === 'web' ? tool.name + ' wordt geopend in de browser.' : tool.name + ' wordt gestart.' });
    openTarget(tool.target).catch((e) => this.setState({ notice: tool.name + ' kon niet worden geopend: ' + errorText(e) }));
  }
  startForm(tool, section, task) {
    this.setState({ mode: 'edit', view: 'form', edit: tool ? tool.id : null, sel: tool ? tool.id : this.state.sel,
      fSection: tool ? tool.section : (section || 'Orientatie'), fTask: tool ? tool.task : (task || ''),
      fName: tool ? tool.name : '', fKind: tool ? tool.kind : 'web', fTarget: tool ? tool.target : '', error: '', notice: '' });
  }
  renderVals() {
    const s = this.state;
    const editing = s.mode === 'edit';
    const sel = s.tools.find((x) => x.id === s.sel) || null;
    const web = s.fKind === 'web';
    const sections = s.sections.map((title) => {
      const tasks = [];
      s.tools.filter((x) => x.section === title).forEach((x) => {
        let task = tasks.find((k) => k.name === x.task);
        if (!task) { task = { name: x.task, links: [], addLabel: 'Knop toevoegen aan ' + x.task, add: () => this.startForm(null, title, x.task) }; tasks.push(task); }
        task.links.push({
          name: x.name, isWeb: x.kind === 'web', isApp: x.kind !== 'web', empty: x.target ? 'false' : 'true',
          pressed: editing && x.id === s.sel ? 'true' : 'false',
          title: x.target ? (x.kind === 'web' ? x.target : 'Start ' + x.name) : 'Nog geen adres; klik om het in te vullen',
          pick: () => (this.state.mode === 'edit' ? this.setState({ sel: x.id, view: 'detail', notice: '' }) : this.open(x))
        });
      });
      return { title: title, tasks: tasks, addLabel: 'Taak toevoegen aan ' + title, add: () => this.startForm(null, title, '') };
    });
    const submit = (e) => {
      if (e && e.preventDefault) e.preventDefault();
      const st = this.state, name = (st.fName || '').trim(), task = (st.fTask || '').trim(), target = (st.fTarget || '').trim();
      if (!task) { this.setState({ error: 'Geef de taak een naam, bijvoorbeeld Zonnestudie.' }); return; }
      if (!name) { this.setState({ error: 'Geef de knop een naam.' }); return; }
      if (target && st.fKind === 'web' && !/^https?:\/\//i.test(target)) { this.setState({ error: 'Een webadres begint met https://' }); return; }
      if (target && st.fKind === 'app' && !/\.(exe|lnk|bat|app)$/i.test(target)) { this.setState({ error: 'Kies een programmabestand, bijvoorbeeld een .exe.' }); return; }
      const item = { section: st.fSection, task: task, name: name, kind: st.fKind, target: target };
      if (st.edit) this.setState({ view: 'detail', sel: st.edit, tools: st.tools.map((x) => (x.id === st.edit ? Object.assign({}, x, item) : x)) });
      else { const id = Date.now(); this.setState({ view: 'detail', sel: id, tools: st.tools.concat(Object.assign({ id: id }, item)) }); }
    };
    const empty = s.tools.filter((x) => !x.target).length;
    return {
      ...shell(this, 'tools'),
      none: null,
      countLabel: s.tools.length + ' snelkoppelingen in ' + s.sections.length + ' fasen',
      intro: editing ? 'Kies een knop om hem te bewerken. Met + voeg je een knop aan een taak toe, of een nieuwe taak aan een fase.'
        : 'Per fase de taken en de websites en programma\u2019s die erbij horen. Klik op een knop om hem te openen.' + (empty ? ' Een knop met een lijn heeft nog geen adres.' : ''),
      usePressed: editing ? 'false' : 'true', editPressed: editing ? 'true' : 'false',
      pickUse: () => this.setState({ mode: 'use', view: 'detail', error: '' }),
      pickEdit: () => this.setState({ mode: 'edit', view: 'detail', notice: '' }),
      editing: editing,
      sections: sections,
      showDetail: editing && s.view === 'detail' && !!sel, showHint: editing && s.view === 'detail' && !sel, showForm: editing && s.view === 'form',
      sel: sel ? { name: sel.name, where: sel.section + ' \u00b7 ' + sel.task, kindLong: sel.kind === 'web' ? 'Website, opent in de browser' : 'Programma op deze computer', target: sel.target || 'Nog geen adres', openLabel: sel.kind === 'web' ? 'Openen in browser' : 'Programma starten' } : { name: '', where: '', kindLong: '', target: '', openLabel: '' },
      openSel: () => sel && this.open(sel),
      editSel: () => sel && this.startForm(sel),
      moveUp: () => {
        const arr = this.state.tools.slice(), i = arr.findIndex((x) => x.id === this.state.sel);
        if (i < 0) return;
        let j = i - 1;
        while (j >= 0 && (arr[j].section !== arr[i].section || arr[j].task !== arr[i].task)) j--;
        if (j >= 0) { const x = arr[i]; arr[i] = arr[j]; arr[j] = x; this.setState({ tools: arr }); }
      },
      removeSel: () => this.setState({ tools: this.state.tools.filter((x) => x.id !== this.state.sel), sel: null, notice: '' }),
      hasNotice: !!s.notice, notice: s.notice,
      formTitle: s.edit ? 'Knop bewerken' : 'Nieuwe knop',
      submitLabel: s.edit ? 'Opslaan' : 'Knop toevoegen',
      phases: s.sections.map((p) => ({ label: p, pressed: s.fSection === p ? 'true' : 'false', pick: () => this.setState({ fSection: p }) })),
      fTask: s.fTask, fName: s.fName, fTarget: s.fTarget,
      typeTask: (e) => this.setState({ fTask: e.target.value, error: '' }),
      typeName: (e) => this.setState({ fName: e.target.value, error: '' }),
      typeTarget: (e) => this.setState({ fTarget: e.target.value, error: '' }),
      webPressed: web ? 'true' : 'false', appPressed: web ? 'false' : 'true',
      pickWeb: () => this.setState({ fKind: 'web', error: '' }),
      pickApp: () => this.setState({ fKind: 'app', error: '' }),
      targetLabel: web ? 'Webadres' : 'Pad naar het programma',
      targetPlaceholder: web ? 'https://' : 'C:\\Program Files\\\u2026\\programma.exe',
      targetHint: web ? 'Opent in je standaardbrowser. Leeg laten mag; dan vul je het later in.' : 'Een .exe of een snelkoppeling (.lnk) op deze computer.',
      hasError: !!s.error, error: s.error,
      submit: submit,
      cancel: () => this.setState({ view: 'detail', error: '' })
    };
  }
}

export default Component;
