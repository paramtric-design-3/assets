import { convertFileSrc, invoke, isTauri } from '@tauri-apps/api/core';
import { DEMO } from './demo';

/** The library: everything the app found in the linked folders. One store for all screens; a screen re-renders when
 * it changes (see dc/runtime.ts). The linked folders themselves are set on the Instellingen screen. */

export type Item = {
  path: string; name: string; ext: string; size: number; modified: number; category: string;
  folders: string[]; link: string; preview?: string | null;
  /** Only in the browser preview: which of the template's line drawings to show. */
  art?: number;
};
export type Project = { path: string; name: string; modified: number; link: string };
export type Link = { id: number; path: string; label: string; kind: string; cats?: Record<string, string> };
type Index = { items: Item[]; projects: Project[]; offline: string[]; truncated: boolean };

export const LINKS_KEY = 'asset-manager.linked-folders';

export function loadLinks(): Link[] {
  try { const saved = JSON.parse(localStorage.getItem(LINKS_KEY) || '[]'); if (Array.isArray(saved)) return saved; } catch { /* nothing saved */ }
  return [];
}

type State = { index: Index; status: 'idle' | 'loading' | 'ready' | 'error'; error: string; scanned: Date | null; query: string };

const listeners = new Set<() => void>();
const state: State = { index: { items: [], projects: [], offline: [], truncated: false }, status: 'idle', error: '', scanned: null, query: '' };

function emit() { listeners.forEach((f) => f()); }

export const library = {
  get desktop() { return isTauri(); },
  get state() { return state; },
  subscribe(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; },

  /** Reads the linked folders again. In a browser the template's example library is shown. */
  async refresh() {
    if (!isTauri()) { state.index = DEMO; state.status = 'ready'; state.scanned = new Date(2026, 11, 10); emit(); return; }
    state.status = 'loading'; emit();
    try {
      const links = loadLinks().map((l) => ({ path: l.path, label: l.label, kind: l.kind, cats: l.cats || {} }));
      state.index = await invoke<Index>('index_library', { links });
      state.status = 'ready'; state.error = ''; state.scanned = new Date();
    } catch (e) {
      state.status = 'error'; state.error = e instanceof Error ? e.message : String(e);
    }
    emit();
  },
  ensure() { if (state.status === 'idle') void this.refresh(); },

  items(category: string) { return state.index.items.filter((i) => i.category === category); },
  item(path: string) { return state.index.items.find((i) => i.path === path) || null; },
  get projects() { return state.index.projects; },
  project(path: string) { return state.index.projects.find((p) => p.path === path) || null; },
  /** Documents (PDF, EPUB, Word) anywhere in the library, projects included. */
  documents(exts: string[]) { return state.index.items.filter((i) => exts.includes(i.ext)); },
  /** Documents inside a project folder. */
  projectDocuments(project: Project) {
    const sep = project.path.includes('\\') ? '\\' : '/';
    return state.index.items.filter((i) => i.path.startsWith(project.path + sep) && ['pdf', 'epub', 'docx'].includes(i.ext));
  },

  get query() { return state.query; },
  setQuery(q: string) { state.query = q; emit(); },
};

/** A URL for an image on disk, for <img src>. */
export function imageUrl(path?: string | null) {
  if (!path) return '';
  return isTauri() ? convertFileSrc(path) : path;
}

export const dateLabel = (seconds: number) => new Date(seconds * 1000).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', year: 'numeric' });

export function sizeLabel(bytes: number) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return Math.round(bytes / 1024) + ' kB';
  if (bytes < 1024 * 1024 * 1024) return (bytes / 1024 / 1024).toLocaleString('nl-NL', { maximumFractionDigits: 1 }) + ' MB';
  return (bytes / 1024 / 1024 / 1024).toLocaleString('nl-NL', { maximumFractionDigits: 1 }) + ' GB';
}
