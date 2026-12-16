import { useEffect, type ComponentType } from 'react';
import { useRoute, type Route } from './router';
import { MainPage } from './pages/Main';
import { DetailPage } from './pages/Detail';
import { SettingsPage } from './pages/Settings';
import { InstellingenPage } from './pages/Instellingen';
import { ToolsPage } from './pages/Tools';
import { SiteAnalysePage } from './pages/SiteAnalyse';
import { ReaderPage } from './pages/Reader';
import { EditorPage } from './pages/Editor';
import { KleurenPage } from './pages/Kleuren';
import { startColorShortcut } from './library/colors';

// Ctrl+Alt+C keeps a colour from anywhere on the screen, whichever screen is open.
startColorShortcut();

/** One screen per address; each screen is one artboard of the Atelier app template. The library grid serves the
 * five collections: 3D objecten, 2D objecten, Materialen, Templates and Bronnen. */
const SCREENS: Record<Route, { page: ComponentType; title: string }> = {
  objecten: { page: MainPage, title: '3D objecten' },
  objecten2d: { page: MainPage, title: '2D objecten' },
  materialen: { page: MainPage, title: 'Materialen' },
  templates: { page: MainPage, title: 'Templates' },
  bronnen: { page: MainPage, title: 'Bronnen' },
  detail: { page: DetailPage, title: 'Object' },
  project: { page: SettingsPage, title: 'Project' },
  instellingen: { page: InstellingenPage, title: 'Instellingen' },
  tools: { page: ToolsPage, title: 'Tools' },
  site: { page: SiteAnalysePage, title: 'Site-analyse' },
  kleuren: { page: KleurenPage, title: 'Kleuren' },
  lezen: { page: ReaderPage, title: 'Lezen' },
  bewerken: { page: EditorPage, title: 'Bewerken' },
};

export function App() {
  const { route, param } = useRoute();
  const { page: Page, title } = SCREENS[route];
  const name = param ? param.split(/[\\/]/).pop()!.replace(/\.[^.]+$/, '') : '';
  useEffect(() => { document.title = (name || title) + ' · Asset Manager'; window.scrollTo(0, 0); }, [title, name]);
  return <Page key={route + '|' + param} />;
}
