import { invoke, isTauri } from '@tauri-apps/api/core';

/** Reading and writing files on disk through the desktop shell. In a browser, JSON files live in localStorage, so
 * the preview can still save project settings and marks. */

export async function readBytes(path: string): Promise<ArrayBuffer> {
  if (!isTauri()) throw new Error('Bestanden lezen werkt in de desktop-app.');
  return invoke<ArrayBuffer>('read_file', { path });
}

export async function writeBytes(path: string, bytes: Uint8Array): Promise<void> {
  if (!isTauri()) throw new Error('Opslaan werkt in de desktop-app.');
  await invoke('write_file', bytes, { headers: { 'x-target': encodeURIComponent(path) } });
}

export async function readJson<T>(path: string): Promise<T | null> {
  if (!isTauri()) { try { return JSON.parse(localStorage.getItem('file:' + path) || 'null'); } catch { return null; } }
  try { return JSON.parse(new TextDecoder().decode(await readBytes(path))) as T; } catch { return null; }
}

export async function writeJson(path: string, data: unknown): Promise<void> {
  const text = JSON.stringify(data, null, 2);
  if (!isTauri()) { localStorage.setItem('file:' + path, text); return; }
  await writeBytes(path, new TextEncoder().encode(text));
}

export const join = (folder: string, name: string) => folder + (folder.includes('\\') ? '\\' : '/') + name;
export const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e)).replace(/^Error: /, '');
