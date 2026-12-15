// The library grid. One screen for the five collections in the menu; which one comes from the address.
import { DCLogic } from '../dc/runtime';
import { shell } from '../library/shell';
import { library, imageUrl, dateLabel } from '../library/store';
import { ART, ART_MODEL, ART_PLAN, ART_PAGE, ART_FILE } from '../library/art';
import { href, go } from '../router';
import { addFiles, openFile } from '../library/actions';
import { Button } from '../components/atelier';
import React from 'react';

const COLLECTIONS = {
  '#/objecten': { key: 'objecten', category: '3D objecten', eyebrow: 'Bibliotheek', title: '3D objecten', word: ['object', 'objecten'], add: 'Object toevoegen' },
  '#/objecten/2d': { key: 'objecten2d', category: '2D objecten', eyebrow: 'Bibliotheek', title: '2D objecten', word: ['tekening', 'tekeningen'], add: 'Tekening toevoegen' },
  '#/objecten/materialen': { key: 'materialen', category: 'Materialen', eyebrow: 'Bibliotheek', title: 'Materialen', word: ['materiaal', 'materialen'], add: 'Materiaal toevoegen' },
  '#/templates': { key: 'templates', category: 'Templates', eyebrow: 'Bibliotheek', title: 'Templates', word: ['template', 'templates'], add: 'Template toevoegen' },
  '#/bronnen': { key: 'bronnen', category: 'Bronnen', eyebrow: 'Bibliotheek', title: 'Bronnen', word: ['bron', 'bronnen'], add: 'Bron toevoegen' },
};

function artFor(item) {
  if (typeof item.art === 'number') return ART[item.art];
  if (['pdf', 'epub', 'docx', 'dotx', 'xlsx', 'csv', 'indd'].includes(item.ext)) return ART_PAGE;
  if (['dwg', 'dxf', 'dwt', 'svg'].includes(item.ext)) return ART_PLAN;
  if (['3dm', 'obj', 'skp', 'fbx', 'stl', 'glb', 'gltf', 'dae', '3ds', 'max', 'blend', 'c4d', 'ifc'].includes(item.ext)) return ART_MODEL;
  return ART_FILE;
}

class Component extends DCLogic {
  constructor(props) {
    super(props);
    this.col = COLLECTIONS[location.hash.split('?')[0]] || COLLECTIONS['#/objecten'];
    this.state = { tab: 'Alle', sort: 'naam', notice: '' };
  }
  renderVals() {
    const s = this.state, col = this.col;
    const all = library.items(col.category);
    const q = library.query.trim().toLowerCase();
    const groupOf = (i) => i.folders[0] || i.link;
    const groups = [];
    all.forEach((i) => { const g = groupOf(i); if (!groups.includes(g)) groups.push(g); });
    const tab = groups.includes(s.tab) ? s.tab : 'Alle';
    let shown = all.filter((i) => (tab === 'Alle' || groupOf(i) === tab) && (!q || (i.name + ' ' + i.folders.join(' ')).toLowerCase().includes(q)));
    shown = shown.slice().sort(s.sort === 'datum' ? (a, b) => b.modified - a.modified : (a, b) => a.name.localeCompare(b.name, 'nl'));
    const newest = all.reduce((m, i) => Math.max(m, i.modified), 0);
    const st = library.state;
    const count = shown.length + ' ' + (shown.length === 1 ? col.word[0] : col.word[1]);
    const caption = s.notice || (st.status === 'loading' ? 'Mappen worden gelezen…'
      : st.status === 'error' ? 'Lezen lukte niet: ' + st.error
      : count + (q ? ' voor “' + library.query.trim() + '”' : '') + (newest ? ' · laatst bijgewerkt ' + dateLabel(newest) : '') + (s.sort === 'datum' ? ' · nieuwste eerst' : ''));
    const opensDirectly = (i) => !['3D objecten', '2D objecten', 'Materialen'].includes(col.category) && i.ext !== 'pdf' && i.ext !== 'epub' && i.ext !== 'docx';
    const target = (i) => i.ext === 'pdf' || i.ext === 'epub' ? href('lezen', i.path) : i.ext === 'docx' ? href('bewerken', i.path)
      : opensDirectly(i) ? '#' : href('detail', i.path);
    return {
      ...shell(this, col.key),
      eyebrow: col.eyebrow, title: col.title,
      refresh: () => { this.setState({ notice: '' }); library.refresh(); },
      addLabel: col.add,
      add: () => addFiles(col.category, tab === 'Alle' ? null : tab).then((msg) => msg && this.setState({ notice: msg })),
      sortLabel: s.sort === 'datum' ? 'Sorteren op naam' : 'Nieuwste eerst', sortPressed: s.sort === 'datum' ? 'true' : 'false',
      toggleSort: () => this.setState({ sort: s.sort === 'datum' ? 'naam' : 'datum' }),
      tabs: ['Alle'].concat(groups), tab, pickTab: (t) => this.setState({ tab: t }),
      caption,
      empty: st.status !== 'loading' && all.length === 0,
      emptyText: library.desktop ? 'Er zijn nog geen ' + col.word[1] + ' gevonden. Koppel een map met de categorie ' + col.category + ' in Instellingen.' : '',
      cards: shown.slice(0, 2000).map((i) => ({
        key: i.path, name: i.name,
        meta: i.meta || [groupOf(i), i.ext.toUpperCase()].join(' · '),
        image: i.preview ? imageUrl(i.preview) : '',
        cls: col.category === 'Materialen' ? 'card-fill' : '',
        art: artFor(i),
        href: target(i),
        open: opensDirectly(i) ? (e) => { e.preventDefault(); openFile(i.path).then((msg) => msg && this.setState({ notice: msg })); } : undefined
      })),
      ctaTitle: 'Mist er ' + (col.category === 'Materialen' ? 'een materiaal' : col.category === 'Templates' ? 'een template' : col.category === 'Bronnen' ? 'een bron' : 'een object') + '?',
      cta: React.createElement(Button, { variant: 'primary', size: 'sm', onClick: () => openFile('mailto:?subject=' + encodeURIComponent('Aanvraag ' + col.word[0])) }, (col.category === 'Materialen' ? 'Materiaal' : col.category === 'Templates' ? 'Template' : col.category === 'Bronnen' ? 'Bron' : 'Object') + ' aanvragen'),
      go
    };
  }
}

export default Component;
