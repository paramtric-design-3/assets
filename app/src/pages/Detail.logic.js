// An object of the library. The model is read from disk and drawn in lines like the template's drawings; the
// three views and the dimensions come from the model, the materials and documents from the object's folder.
import { invoke } from '@tauri-apps/api/core';
import { DCLogic } from '../dc/runtime';
import { shell } from '../library/shell';
import { library, imageUrl, dateLabel, sizeLabel } from '../library/store';
import { ART, ART_MODEL, ART_PLAN, ART_FILE } from '../library/art';
import { READABLE_3D, loadModel, mountViewer, renderViews } from '../library/model';
import { copyTo, openFile, reveal } from '../library/actions';
import { routeParam, href } from '../router';

const IMAGE = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'tif', 'tiff'];
const COLLECTION = { '3D objecten': ['objecten', '3D objecten'], '2D objecten': ['objecten2d', '2D objecten'], Materialen: ['materialen', 'Materialen'], Templates: ['templates', 'Templates'], Bronnen: ['bronnen', 'Bronnen'] };
const FORMATS = { '3dm': 'Rhino', obj: 'OBJ', skp: 'SketchUp', fbx: 'FBX', stl: 'STL', glb: 'glTF', gltf: 'glTF', dae: 'Collada', '3ds': '3ds Max (3DS)', max: '3ds Max', blend: 'Blender', c4d: 'Cinema 4D', ifc: 'IFC', dwg: 'AutoCAD', dxf: 'DXF', svg: 'SVG' };
const folderOf = (p) => p.slice(0, Math.max(p.lastIndexOf('\\'), p.lastIndexOf('/')));
const fmtCm = (n) => (Math.round(n * 10) / 10).toLocaleString('nl-NL', { maximumFractionDigits: n < 10 ? 1 : 0 });

class Component extends DCLogic {
  constructor(props) {
    super(props);
    this.path = routeParam();
    this.state = { tab: 'Overzicht', info: null, views: null, loading: false, error: '', files: [], projectsOpen: false, notice: '' };
    this.host = null;
    this.viewerRef = (el) => { this.host = el; this.mount(); };
  }
  componentDidMount() {
    const item = library.item(this.path);
    const ext = (item ? item.ext : this.path.split('.').pop() || '').toLowerCase();
    if (!library.desktop) return;
    invoke('list_dir', { path: folderOf(this.path) }).then((files) => this.setState({ files })).catch(() => {});
    if (READABLE_3D.includes(ext)) {
      this.setState({ loading: true });
      loadModel(this.path, ext)
        .then((info) => { this.setState({ info, loading: false }); this.mount(); setTimeout(() => { try { this.setState({ views: renderViews(info) }); } catch (e) { /* no WebGL */ } }, 30); })
        .catch((e) => this.setState({ loading: false, error: (e && e.message) || String(e) }));
    }
  }
  componentWillUnmount() { if (this.stop) this.stop(); }
  mount() {
    if (this.stop || !this.host || !this.state.info) return;
    try { this.stop = mountViewer(this.host, this.state.info); } catch (e) { this.setState({ error: 'Dit scherm kan geen 3D tonen.' }); }
  }
  renderVals() {
    const s = this.state, path = this.path;
    const item = library.item(path) || { path, name: path.split(/[\\/]/).pop().replace(/\.[^.]+$/, ''), ext: (path.split('.').pop() || '').toLowerCase(), size: 0, modified: 0, category: '3D objecten', folders: [], link: '', preview: null };
    const [navKey, backLabel] = COLLECTION[item.category] || COLLECTION['3D objecten'];
    const words = item.name.split(' ');
    const info = s.info;
    const images = s.files.filter((f) => !f.dir && IMAGE.includes(f.ext) && f.path !== item.preview);
    const docs = s.files.filter((f) => !f.dir && ['pdf', 'epub', 'docx'].includes(f.ext));
    const sheet = docs.find((d) => d.ext === 'pdf');
    const is3d = READABLE_3D.includes(item.ext);
    const isImage = IMAGE.includes(item.ext);
    const image = isImage ? item.path : item.preview;
    const showViewer = !!info;
    const dims = info ? [
      ['Breedte × diepte × hoogte', [info.size.x, info.size.y, info.size.z].map((n) => fmtCm(n * info.toCm)).join(' × ')],
      ['Breedte', fmtCm(info.size.x * info.toCm)], ['Diepte', fmtCm(info.size.y * info.toCm)], ['Hoogte', fmtCm(info.size.z * info.toCm)]
    ] : [];
    const specs = [
      ['Bestand', item.name + '.' + item.ext],
      ['Formaat', FORMATS[item.ext] || item.ext.toUpperCase()],
      ['Grootte', item.size ? sizeLabel(item.size) : '—'],
      ['Gewijzigd', item.modified ? dateLabel(item.modified) : '—'],
      ['Map', (item.link ? [item.link].concat(item.folders) : item.folders).join(' / ') || folderOf(path)]
    ].concat(info ? [['Hoekpunten', info.vertices.toLocaleString('nl-NL')], ['Driehoeken', info.triangles.toLocaleString('nl-NL')], ['Eenheid in het bestand', info.unit + (info.unitKnown ? '' : ' (aangenomen)')]] : []);
    const tab = s.tab;
    const projects = library.projects;
    const note = s.loading ? 'Model laden…' : s.error ? s.error : showViewer ? 'Sleep om te draaien, scroll om te zoomen' : (!library.desktop && is3d ? 'Het model is te zien in de desktop-app' : '');
    return {
      ...shell(this, navKey),
      none: null, yes: true,
      backHref: href(navKey), backLabel,
      titleA: words[0], titleB: words.slice(1).join(' '),
      hasSheet: !!sheet, sheetHref: sheet ? href('lezen', sheet.path) : '#',
      reveal: () => reveal(path).then((m) => m && this.setState({ notice: m })),
      projectsOpen: s.projectsOpen ? 'true' : 'false', showProjects: s.projectsOpen,
      toggleProjects: () => this.setState({ projectsOpen: !s.projectsOpen }),
      noProjects: projects.length === 0,
      projects: projects.map((p) => ({ key: p.path, name: p.name, meta: p.link, pick: () => {
        this.setState({ projectsOpen: false, notice: 'Kopiëren naar ' + p.name + '…' });
        copyTo(path, p.path).then((m) => this.setState({ notice: m ? 'Kopiëren lukte niet: ' + m : item.name + ' staat nu in ' + p.name + '.' }));
      } })),
      viewerRef: this.viewerRef,
      showImage: !showViewer && !!image, image: imageUrl(image),
      imageWidth: isImage ? '100%' : '72%', imageFit: isImage ? 'cover' : 'contain',
      showArt: !showViewer && !image && !s.loading,
      art: typeof item.art === 'number' ? ART[item.art] : is3d || item.category === '3D objecten' ? ART_MODEL : item.category === '2D objecten' ? ART_PLAN : ART_FILE,
      viewerNote: s.notice || note,
      hasViews: !!s.views,
      views: s.views ? [
        { label: 'Zijaanzicht' + (info ? ' · ' + fmtCm(info.size.y * info.toCm) + ' diep' : ''), src: s.views.side },
        { label: 'Vooraanzicht' + (info ? ' · ' + fmtCm(info.size.x * info.toCm) + ' breed' : ''), src: s.views.front },
        { label: 'Bovenaanzicht' + (info ? ' · ' + fmtCm(info.size.z * info.toCm) + ' hoog' : ''), src: s.views.top }
      ] : [],
      tabs: ['Overzicht', 'Specificaties', 'Materialen', 'Documenten'], tab, pickTab: (t) => this.setState({ tab: t }),
      kindLabel: item.category === 'Materialen' ? 'Materiaal' : item.category === '2D objecten' ? '2D tekening' : is3d || item.category === '3D objecten' ? '3D model' : 'Bestand',
      fileLine: [FORMATS[item.ext] || item.ext.toUpperCase(), item.size ? sizeLabel(item.size) : '', item.modified ? 'gewijzigd ' + dateLabel(item.modified) : ''].filter(Boolean).join(' · '),
      showSpecs: tab === 'Specificaties' || tab === 'Overzicht', specs: tab === 'Overzicht' ? specs.slice(0, 5) : specs,
      showMaterials: tab === 'Materialen' || (tab === 'Overzicht' && images.length > 0),
      materialsTitle: 'Materialen en texturen', materialsAside: images.length ? Math.min(images.length, 12) + ' van ' + images.length : '',
      materials: images.slice(0, 12).map((f) => ({ key: f.path, color: 'url("' + imageUrl(f.path) + '") center / cover', name: f.name.replace(/\.[^.]+$/, ''), code: f.ext.toUpperCase() + ' · ' + sizeLabel(f.size) })),
      noMaterials: tab === 'Materialen' && images.length === 0,
      showDocs: tab === 'Documenten', docsAside: docs.length ? String(docs.length) : '',
      docs: docs.map((d) => ({ key: d.path, name: d.name, meta: d.ext.toUpperCase() + ' · ' + sizeLabel(d.size), href: d.ext === 'docx' ? href('bewerken', d.path) : href('lezen', d.path) })),
      noDocs: docs.length === 0,
      showDims: (tab === 'Overzicht' || tab === 'Specificaties') && dims.length > 0, dims,
      footnote: info ? 'Maten in centimeters, gemeten aan de buitenkant van het model' + (info.unitKnown ? '.' : '. Het bestand noemt geen eenheid; ' + info.unit + ' is aangenomen uit de grootte.') : is3d ? '' : 'Dit formaat kan de app niet in 3D tonen. Open het bestand in zijn eigen programma.',
      open: () => openFile(path).then((m) => m && this.setState({ notice: m })),
      openLabel: ({ '3dm': 'Openen in Rhino', skp: 'Openen in SketchUp', dwg: 'Openen in AutoCAD', dxf: 'Openen in AutoCAD', max: 'Openen in 3ds Max', blend: 'Openen in Blender', c4d: 'Openen in Cinema 4D' })[item.ext] || 'Openen'
    };
  }
}

export default Component;
