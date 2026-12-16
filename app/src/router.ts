import { useEffect, useState } from 'react';

/** The screens and their addresses. A screen can take one parameter after its address, such as the path of the
 * object, project or document it shows: #/object/<path>. */
export const ROUTES = {
  objecten: '#/objecten',
  objecten2d: '#/objecten/2d',
  materialen: '#/objecten/materialen',
  templates: '#/templates',
  bronnen: '#/bronnen',
  detail: '#/object',
  project: '#/project',
  instellingen: '#/instellingen',
  tools: '#/tools',
  site: '#/tools/site-analyse',
  kleuren: '#/tools/kleuren',
  lezen: '#/lezen',
  bewerken: '#/bewerken',
} as const;
export type Route = keyof typeof ROUTES;
export type Place = { route: Route; param: string };

const ORDER = (Object.entries(ROUTES) as [Route, string][]).sort((a, b) => b[1].length - a[1].length);

export function placeOf(hash: string): Place | null {
  for (const [route, base] of ORDER) {
    if (hash === base) return { route, param: '' };
    if (hash.startsWith(base + '/')) return { route, param: decodeURIComponent(hash.slice(base.length + 1)) };
  }
  return null;
}

/** The address of a screen, with a parameter such as a file path. */
export const href = (route: Route, param?: string) => ROUTES[route] + (param ? '/' + encodeURIComponent(param) : '');

let current: Place = placeOf(location.hash) ?? { route: 'objecten', param: '' };
/** The parameter of the screen that is open, for a screen's logic to read when it starts. */
export const routeParam = () => current.param;
export const go = (route: Route, param?: string) => { location.hash = href(route, param); };

/** The current screen. A link to "#" (a menu item without a screen yet) leaves the current screen open. */
export function useRoute(): Place {
  const [place, setPlace] = useState<Place>(current);
  useEffect(() => {
    const onHash = () => {
      const next = placeOf(location.hash);
      if (next) { current = next; setPlace(next); return; }
      history.replaceState(null, '', href(current.route, current.param));
    };
    window.addEventListener('hashchange', onHash);
    if (!placeOf(location.hash)) history.replaceState(null, '', href(current.route, current.param));
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  return place;
}
