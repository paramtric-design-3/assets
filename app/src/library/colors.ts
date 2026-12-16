// The kept colours and palettes of the Kleuren screen. They are kept on this computer and survive a restart.
// A colour comes from the screen in two ways: the Kleur kiezen button (the browser's eyedropper, then the shell for
// the program and window under it), or the shortcut Ctrl+Alt+C anywhere on Windows, which the shell sends as the
// event `color-picked`, also while the app is in the background.
import { invoke, isTauri } from '@tauri-apps/api/core';

export type Color = { id: number; hex: string; name: string; app: string; win: string; at: string; pinned: boolean; around: string[] | null };
export type Palette = { id: number; name: string; ids: number[] };
export type Pick = { hex: string; around: string[]; app: string; window: string; toPalette: boolean };
type Data = { colors: Color[]; palettes: Palette[]; palette: number | null };

const KEY = 'asset-manager.colors';
const listeners = new Set<() => void>();

const pad = (n: number) => String(n).padStart(2, '0');
/** Local time as 2026-12-16T09:12:00, as the screen shows it. */
export function nowStamp(d = new Date()) {
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
}

/** Example content for the interface in a browser, as in the template. */
function demo(): Data {
  const c = (id: number, hex: string, name: string, app: string, win: string, at: string, pinned = false): Color => ({ id, hex, name, app, win, at, pinned, around: null });
  return {
    colors: [
      c(1, '#9c4a36', 'Baksteen gevel', 'Chrome', 'Wienerberger Forum Rood genuanceerd', '2026-12-16T09:12:00', true),
      c(2, '#b58b5c', '', 'Foto’s', 'IMG_2041.jpg', '2026-12-16T09:40:00'),
      c(3, '#8d9497', 'Zink dakrand', 'Rhino', 'Woning Bloemendaal.3dm', '2026-12-16T11:05:00', true),
      c(4, '#ece7dc', 'Kalkpleister', 'Acrobat', 'Materiaalstaat DO.pdf', '2026-12-16T14:22:00'),
      c(5, '#d8d2c6', 'Terrazzo vloer', 'Foto’s', 'Referentie Atelier Haarlem.jpg', '2026-12-15T10:02:00', true),
      c(6, '#5d6b4a', 'Sedumdak', 'Chrome', 'Sempergreen Sedum', '2026-12-15T10:30:00'),
      c(7, '#2f3a4a', 'Kozijn antraciet', 'Rhino', 'Kozijnen.3dm', '2026-12-15T16:05:00'),
      c(8, '#7b6a58', 'Gerookt eiken', 'Chrome', 'Dinesen Oak Heart', '2026-12-12T14:55:00'),
    ],
    palettes: [{ id: 1, name: 'Woning Bloemendaal', ids: [1, 4, 3, 8, 7] }],
    palette: 1,
  };
}

function load(): Data {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved && Array.isArray(saved.colors)) return { colors: saved.colors, palettes: saved.palettes || [], palette: saved.palette ?? null };
  } catch { /* nothing kept yet */ }
  return isTauri() ? { colors: [], palettes: [{ id: 1, name: 'Palet 1', ids: [] }], palette: 1 } : demo();
}

let data: Data = load();

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* storage unavailable */ }
  listeners.forEach((fn) => fn());
}

export const colorStore = {
  get: () => data,
  set(patch: Partial<Data>) { data = { ...data, ...patch }; save(); },
  subscribe(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; },
  /** Keeps a picked colour; with `toPalette` it also goes on the open palette. Returns its id. */
  add(p: Pick): number {
    const id = Date.now();
    const color: Color = { id, hex: p.hex.toLowerCase().slice(0, 7), name: '', app: p.app || 'Scherm', win: p.window || '', at: nowStamp(), pinned: false, around: p.around?.length === 9 ? p.around : null };
    let palettes = data.palettes;
    if (p.toPalette) {
      if (!palettes.length) palettes = [{ id: 1, name: 'Palet 1', ids: [] }];
      const open = palettes.find((x) => x.id === data.palette) || palettes[0];
      palettes = palettes.map((x) => (x.id === open.id ? { ...x, ids: x.ids.concat(id) } : x));
    }
    data = { ...data, colors: data.colors.concat(color), palettes };
    save();
    lastPicked = id;
    return id;
  },
};

/** The colour picked last, so the screen can show its card. */
export let lastPicked: number | null = null;

/** Picks a colour with the eyedropper; the shell adds the program, window and surroundings under the mouse. */
export async function pickOnScreen(toPalette = false): Promise<number | null> {
  const Dropper = (window as unknown as { EyeDropper?: new () => { open(): Promise<{ sRGBHex: string }> } }).EyeDropper;
  if (typeof Dropper !== 'function') throw new Error('Kiezen van het scherm werkt in de desktop-app.');
  let hex: string;
  try { hex = (await new Dropper().open()).sRGBHex; } catch { return null; } // Escape: nothing picked
  let ctx: Partial<Pick> = {};
  if (isTauri()) { try { ctx = await invoke<Pick>('pick_at_cursor'); } catch { /* keep the colour without its source */ } }
  const around = ctx.around ? ctx.around.map((h, i) => (i === 4 ? hex.slice(0, 7) : h)) : [];
  return colorStore.add({ hex, around, app: ctx.app || 'Scherm', window: ctx.window || '', toPalette });
}

/** Listens for the shortcut once, for the whole app. */
let started = false;
export function startColorShortcut(onPicked?: (id: number) => void) {
  if (started || !isTauri()) return;
  started = true;
  import('@tauri-apps/api/event').then(({ listen }) => {
    return listen<Pick>('color-picked', (e) => { const id = colorStore.add(e.payload); onPicked?.(id); });
  }).catch(() => { started = false; });
}
