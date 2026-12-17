import { invoke, isTauri } from '@tauri-apps/api/core';
import { library, loadLinks } from './store';
import { wantedExtensions } from './kinds';

const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e)).replace(/^Error: /, '');

/** Opens a website, an e-mail or a file with its own program. Returns a message when it did not work. */
export async function openFile(target: string): Promise<string> {
  if (!isTauri()) {
    if (/^(https?|mailto):/i.test(target)) { window.open(target, '_blank', 'noopener'); return ''; }
    return 'Openen werkt in de desktop-app.';
  }
  try { await invoke('open_target', { target }); return ''; } catch (e) { return 'Openen lukte niet: ' + errorText(e); }
}

export async function reveal(path: string): Promise<string> {
  if (!isTauri()) return 'Tonen in Verkenner werkt in de desktop-app.';
  try { await invoke('reveal', { path }); return ''; } catch (e) { return errorText(e); }
}

const sep = (p: string) => (p.includes('\\') ? '\\' : '/');

/** Adds files to the library: asks for the files and copies them into the first linked folder of that category,
 * into the subfolder of the open tab when there is one. Returns a message for the screen. */
export async function addFiles(category: string, subfolder: string | null): Promise<string> {
  if (!isTauri()) return 'Toevoegen werkt in de desktop-app.';
  // The first linked folder of that category, or else the first subfolder that was given it.
  const links = loadLinks();
  let link = links.find((l) => l.kind === category);
  let base = link ? link.path : '';
  if (!link) for (const l of links) {
    const sub = Object.keys(l.cats || {}).find((k) => (l.cats || {})[k] === category);
    if (sub) { link = l; base = l.path + sep(l.path) + sub.split('/').join(sep(l.path)); break; }
  }
  if (!link) return 'Geef eerst een map de categorie ' + category + ' in Instellingen.';
  const { open } = await import('@tauri-apps/plugin-dialog');
  const chosen = await open({ multiple: true, filters: [{ name: category, extensions: wantedExtensions(category) }] });
  const files = Array.isArray(chosen) ? chosen : chosen ? [chosen] : [];
  if (!files.length) return '';
  const folder = subfolder ? base + sep(base) + subfolder : base;
  try {
    const copied = await invoke<string[]>('copy_into', { files, folder });
    await library.refresh();
    return copied.length + (copied.length === 1 ? ' bestand' : ' bestanden') + ' toegevoegd aan ' + (subfolder || link.label) + '.';
  } catch (e) {
    return 'Toevoegen lukte niet: ' + errorText(e);
  }
}

/** Copies a file into a folder, such as an object into a project. */
export async function copyTo(path: string, folder: string): Promise<string> {
  if (!isTauri()) return 'Kopiëren werkt in de desktop-app.';
  try { await invoke<string[]>('copy_into', { files: [path], folder }); await library.refresh(); return ''; } catch (e) { return errorText(e); }
}
