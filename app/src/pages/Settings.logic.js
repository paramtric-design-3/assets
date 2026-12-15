// A project folder. Its settings are kept in asset-manager.json inside the folder, so they move with the project and
// everyone with access to the folder sees the same; the documents are the PDF, EPUB and Word files in it.
import { DCLogic } from '../dc/runtime';
import { shell } from '../library/shell';
import { library, dateLabel, sizeLabel } from '../library/store';
import { readJson, writeJson, join, errorText } from '../library/files';
import { reveal } from '../library/actions';
import { routeParam, href } from '../router';

const PHASES = ['Schetsontwerp', 'Voorlopig ontwerp', 'Definitief ontwerp', 'Technisch ontwerp', 'Uitvoering', 'Opgeleverd'];
const EMPTY = { naam: '', opdrachtgever: '', adres: '', fase: 'Schetsontwerp', bouwjaar: '', oppervlakte: '', monument: false, asbest: false, notities: '' };
const FILE = 'asset-manager.json';

class Component extends DCLogic {
  constructor(props) {
    super(props);
    this.projectPath = routeParam();
    const name = this.projectPath.split(/[\\/]/).pop() || 'Project';
    const start = Object.assign({}, EMPTY, { naam: name });
    this.state = { tab: 'Algemeen', f: start, saved: start, status: 'Laden…', notice: '' };
  }
  componentDidMount() {
    readJson(join(this.projectPath, FILE)).then((data) => {
      const f = Object.assign({}, this.state.f, data && data.project ? data.project : {});
      this.setState({ f, saved: f, status: data ? 'Opgeslagen' : 'Nog niet opgeslagen' });
    });
  }
  renderVals() {
    const s = this.state, f = s.f;
    const project = library.project(this.projectPath);
    const clean = JSON.stringify(f) === JSON.stringify(s.saved);
    const field = (key, kind) => (e) => {
      const value = kind === 'check' ? e.currentTarget.checked : e.target.value;
      this.setState({ f: Object.assign({}, this.state.f, { [key]: value }) });
    };
    const save = () => {
      const data = { project: this.state.f, opgeslagen: new Date().toISOString(), app: 'Asset Manager' };
      this.setState({ status: 'Opslaan…' });
      writeJson(join(this.projectPath, FILE), data)
        .then(() => this.setState({ saved: this.state.f, status: 'Opgeslagen' }))
        .catch((e) => this.setState({ status: 'Opslaan lukte niet: ' + errorText(e) }));
    };
    const docs = project ? library.projectDocuments(project) : [];
    const sep = this.projectPath.includes('\\') ? '\\' : '/';
    return {
      ...shell(this, 'project:' + this.projectPath),
      none: null, yes: true,
      title: f.naam || (project ? project.name : 'Project'),
      saveState: clean ? s.status : 'Niet opgeslagen',
      clean,
      cancel: () => this.setState({ f: this.state.saved }),
      save, submit: (e) => { e.preventDefault(); save(); },
      tabs: ['Algemeen', 'Documenten'], tab: s.tab, pickTab: (t) => this.setState({ tab: t }),
      showGeneral: s.tab === 'Algemeen', showDocs: s.tab === 'Documenten',
      phases: PHASES, f,
      set: {
        naam: field('naam'), opdrachtgever: field('opdrachtgever'), adres: field('adres'), fase: field('fase'),
        bouwjaar: field('bouwjaar'), oppervlakte: field('oppervlakte'), monument: field('monument', 'check'), asbest: field('asbest', 'check'), notities: field('notities')
      },
      hasAddress: f.adres.trim().length > 4, siteHref: href('site', f.adres.trim()),
      docsAside: docs.length ? String(docs.length) : '',
      docs: docs.slice().sort((a, b) => b.modified - a.modified).map((d) => ({
        key: d.path, name: d.path.slice(this.projectPath.length + 1).split(sep).join(' / '),
        meta: d.ext.toUpperCase() + ' · ' + sizeLabel(d.size) + ' · ' + dateLabel(d.modified),
        href: d.ext === 'docx' ? href('bewerken', d.path) : href('lezen', d.path)
      })),
      noDocs: docs.length === 0,
      noDocsText: library.desktop ? 'Er staan nog geen PDF-, EPUB- of Word-bestanden in deze projectmap.' : 'De documenten van een projectmap zijn te zien in de desktop-app.',
      reveal: () => reveal(this.projectPath).then((m) => m && this.setState({ status: m }))
    };
  }
}

export default Component;
