import { library } from './store';
import { go, href } from '../router';

/** The sidebar of every screen: collapse state, the menu built from the library, and the search field. */
export type NavKey = 'objecten' | 'objecten2d' | 'materialen' | 'templates' | 'bronnen' | 'lezen' | 'bewerken' | 'tools' | 'site' | 'instellingen' | string;

export function shell(logic: { state: Record<string, any>; setState: (p: Record<string, any>) => void }, current: NavKey) {
  library.ensure();
  const sideShut = !!logic.state.sideShut;
  const objects = library.items('3D objecten').length + library.items('2D objecten').length + library.items('Materialen').length;
  const projects = library.projects;
  return {
    sideClass: sideShut ? 'is-collapsed' : '',
    sideLabel: sideShut ? 'Zijbalk uitklappen' : 'Zijbalk inklappen',
    sideOpen: sideShut ? 'false' : 'true',
    toggleSide: () => logic.setState({ sideShut: !sideShut }),
    searchQ: library.query,
    typeSearch: (e: { target: { value: string } }) => library.setQuery(e.target.value),
    searchKey: (e: { key: string }) => {
      if (e.key === 'Enter' && !['objecten', 'objecten2d', 'materialen', 'templates', 'bronnen'].includes(current)) go('objecten');
      if (e.key === 'Escape') library.setQuery('');
    },
    nav: [
      { label: 'Objecten', count: objects, children: [
        { label: '3D objecten', href: href('objecten'), current: current === 'objecten' },
        { label: '2D objecten', href: href('objecten2d'), current: current === 'objecten2d' },
        { label: 'Materialen', href: href('materialen'), current: current === 'materialen' },
      ] },
      { label: 'Projecten', count: projects.length, children: projects.length
        ? projects.map((p) => ({ label: p.name, href: href('project', p.path), current: current === 'project:' + p.path }))
        : [{ label: 'Projectmap koppelen', href: href('instellingen') }] },
      { label: 'Documenten', children: [
        { label: 'Lezen', href: href('lezen'), current: current === 'lezen' },
        { label: 'Bewerken', href: href('bewerken'), current: current === 'bewerken' },
      ] },
      { label: 'Templates', href: href('templates'), current: current === 'templates' },
      { label: 'Bronnen', href: href('bronnen'), current: current === 'bronnen' },
      { label: 'Tools', children: [
        { label: 'Snelkoppelingen', href: href('tools'), current: current === 'tools' },
        { label: 'Site-analyse', href: href('site'), current: current === 'site' },
        { label: 'Kleuren', href: href('kleuren'), current: current === 'kleuren' },
      ] },
    ],
  };
}
