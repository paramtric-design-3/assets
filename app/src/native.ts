import { invoke, isTauri } from '@tauri-apps/api/core';

/** What the desktop shell adds to the screens. In a browser (the dev server) each function falls back to what a
 * web page can do, or says that it needs the desktop app. */
export const isDesktop = () => isTauri();

/** Opens a website in the browser, or starts a program or file on this computer. */
export async function openTarget(target: string): Promise<void> {
  if (isTauri()) return invoke('open_target', { target });
  if (/^https?:\/\//i.test(target)) { window.open(target, '_blank', 'noopener'); return; }
  throw new Error('Een programma starten werkt in de desktop-app.');
}

export type FolderNode = { label: string; n: number; kids: FolderNode[]; more?: boolean };

/** Reads a linked folder: subfolders to three levels and the number of files. Fails when the folder is unreachable. */
export function scanFolder(path: string): Promise<FolderNode> {
  if (!isTauri()) return Promise.reject(new Error('Mappen lezen werkt in de desktop-app.'));
  return invoke<FolderNode>('scan_folder', { path });
}

/** Asks for a folder with the system dialog. null when the person cancelled or outside the desktop app. */
export async function pickFolder(): Promise<string | null> {
  if (!isTauri()) return null;
  const { open } = await import('@tauri-apps/plugin-dialog');
  const chosen = await open({ directory: true, multiple: false });
  return typeof chosen === 'string' ? chosen : null;
}

export async function appVersion(): Promise<string | null> {
  if (!isTauri()) return null;
  const { getVersion } = await import('@tauri-apps/api/app');
  return getVersion();
}

export type Update = { version: string; notes?: string | null };

export function checkUpdate(channel: 'stable' | 'development' = 'stable'): Promise<Update | null> {
  if (!isTauri()) return Promise.resolve(null);
  return invoke<Update | null>('check_channel_update', { channel });
}

/** Downloads and installs the update; the app restarts when it is done. */
export function installUpdate(expectedVersion: string, channel: 'stable' | 'development' = 'stable'): Promise<void> {
  return invoke('install_channel_update', { channel, expectedVersion });
}

export const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e)).replace(/^Error: /, '');
