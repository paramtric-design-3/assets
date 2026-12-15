import * as pdfjs from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { PDFArray, PDFDict, PDFDocument, PDFHexString, PDFName, PDFNumber, PDFString, type PDFContext, type PDFPage } from 'pdf-lib';
import { splitSentences } from './text';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

/** A PDF in the reader. The text of each page is split into sentences, each with its rectangles in PDF points, so a
 * click on the page can mark a sentence the way the template marks it. Marks are saved in the PDF itself, as
 * Highlight, Underline and Ink annotations that every PDF program shows. The app recognises its own annotations by
 * a name that starts with "am:" and leaves all other annotations alone. */

export type Rect = [number, number, number, number]; // x1, y1, x2, y2 in PDF points, y up
export type Sentence = { text: string; rects: Rect[] };
export type PdfPage = { width: number; height: number; x0: number; y0: number; sentences: Sentence[] | null };
export type Stroke = [number, number][]; // PDF points
export type Marks = Record<string, string>; // key "<page>:0:<sentence>" → "hl:<colour>" or "ul"
export type Ink = Record<number, Stroke[]>;

export const COLORS: Record<string, [number, number, number]> = {
  geel: [0.957, 0.902, 0.639], groen: [0.827, 0.902, 0.812], blauw: [0.824, 0.878, 0.937], roze: [0.945, 0.831, 0.839], grijs: [0.85, 0.85, 0.84],
};
const OURS = 'am:';

function nameOf(dict: PDFDict) {
  const nm = dict.get(PDFName.of('NM'));
  return nm instanceof PDFString || nm instanceof PDFHexString ? nm.decodeText() : '';
}

function annotsOf(page: PDFPage): PDFArray | undefined {
  return page.node.lookupMaybe(PDFName.of('Annots'), PDFArray);
}

/** Reads the app's own marks from a PDF and returns the PDF without them, for drawing. */
async function splitMarks(bytes: Uint8Array) {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
  const marks: Marks = {}, ink: Ink = {};
  doc.getPages().forEach((page, p) => {
    const annots = annotsOf(page);
    if (!annots) return;
    for (let i = annots.size() - 1; i >= 0; i--) {
      const dict = annots.lookupMaybe(i, PDFDict);
      if (!dict) continue;
      const name = nameOf(dict);
      if (!name.startsWith(OURS)) continue;
      const [, kind, a, b] = name.split(':'); // am:hl-geel:<page>:<sentence>, am:ul:<page>:<sentence>, am:ink:<page>:<n>
      if (kind === 'ink') {
        const list = dict.lookupMaybe(PDFName.of('InkList'), PDFArray);
        if (list) for (let k = 0; k < list.size(); k++) {
          const arr = list.lookup(k, PDFArray), pts: Stroke = [];
          for (let j = 0; j + 1 < arr.size(); j += 2) pts.push([(arr.lookup(j, PDFNumber)).asNumber(), (arr.lookup(j + 1, PDFNumber)).asNumber()]);
          (ink[p] = ink[p] || []).push(pts);
        }
      } else if (kind && a !== undefined && b !== undefined) {
        marks[a + ':0:' + b] = kind === 'ul' ? 'ul' : 'hl:' + kind.replace(/^hl-/, '');
      }
      annots.remove(i);
    }
  });
  const clean = await doc.save({ updateFieldAppearances: false });
  return { marks, ink, clean, encrypted: doc.isEncrypted };
}

export async function openPdf(bytes: ArrayBuffer) {
  const original = new Uint8Array(bytes);
  const { marks, ink, clean, encrypted } = await splitMarks(original.slice());
  const doc = await pdfjs.getDocument({ data: clean }).promise;
  const pages: PdfPage[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const [x0, y0, x1, y1] = page.view;
    pages.push({ width: x1 - x0, height: y1 - y0, x0, y0, sentences: null });
  }
  const title = (await doc.getMetadata().catch(() => null))?.info as { Title?: string } | undefined;
  return { doc, pages, marks, ink, encrypted, title: title?.Title || '' };
}

/** The sentences of a page, each with the rectangles of the text it covers. */
export async function pageSentences(doc: pdfjs.PDFDocumentProxy, index: number): Promise<Sentence[]> {
  const page = await doc.getPage(index + 1);
  const content = await page.getTextContent();
  type Run = { start: number; end: number; x: number; y: number; w: number; h: number; str: string; font: string };
  const styles = content.styles as Record<string, { fontFamily?: string }>;
  // Where a sentence starts inside a run of text: measured with a font of the same family, not by counting letters.
  const ctx = document.createElement('canvas').getContext('2d');
  const part = (r: Run, chars: number) => {
    if (chars <= 0) return 0;
    if (chars >= r.str.length || !ctx) return chars / (r.str.length || 1);
    ctx.font = '100px ' + r.font;
    const full = ctx.measureText(r.str).width;
    return full ? ctx.measureText(r.str.slice(0, chars)).width / full : chars / r.str.length;
  };
  let text = '';
  const runs: Run[] = [];
  let lastY: number | null = null;
  for (const raw of content.items) {
    const item = raw as { str: string; transform: number[]; width: number; height: number; hasEOL?: boolean; fontName?: string };
    if (typeof item.str !== 'string') continue;
    const [a, b, , d, e, f] = item.transform;
    const size = Math.hypot(a, b) || Math.abs(d) || item.height || 10;
    if (lastY !== null && Math.abs(f - lastY) > size * 0.5 && !/\s$/.test(text)) text += ' ';
    if (item.str) { runs.push({ start: text.length, end: text.length + item.str.length, x: e, y: f, w: item.width, h: size, str: item.str, font: styles[item.fontName || '']?.fontFamily || 'sans-serif' }); text += item.str; }
    if (item.hasEOL && !/[\s-]$/.test(text)) text += ' ';
    lastY = f;
  }
  const out: Sentence[] = [];
  let pos = 0;
  for (const sentence of splitSentences(text)) {
    const start = text.indexOf(sentence, pos);
    if (start < 0) continue;
    const end = start + sentence.length;
    pos = end;
    const rects: Rect[] = [];
    for (const r of runs) {
      if (r.end <= start || r.start >= end) continue;
      const a = part(r, Math.max(start, r.start) - r.start), b = part(r, Math.min(end, r.end) - r.start);
      rects.push([r.x + r.w * a, r.y - r.h * 0.22, r.x + r.w * b, r.y + r.h * 0.82]);
    }
    if (rects.length) out.push({ text: sentence, rects: merge(rects) });
  }
  return out;
}

/** Joins rectangles on the same line into one. */
function merge(rects: Rect[]): Rect[] {
  const out: Rect[] = [];
  for (const r of rects) {
    const last = out[out.length - 1];
    if (last && Math.abs(last[1] - r[1]) < 1.5 && Math.abs(last[3] - r[3]) < 1.5 && r[0] - last[2] < 6) { last[2] = Math.max(last[2], r[2]); continue; }
    out.push([...r] as Rect);
  }
  return out;
}

/** Draws a page on a canvas at a width in CSS pixels. Returns the scale (pixels per point). */
export async function paintPage(doc: pdfjs.PDFDocumentProxy, index: number, canvas: HTMLCanvasElement, cssWidth: number) {
  const page = await doc.getPage(index + 1);
  const base = page.getViewport({ scale: 1 });
  const scale = cssWidth / base.width;
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  const viewport = page.getViewport({ scale: scale * ratio });
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  canvas.style.width = cssWidth + 'px';
  canvas.style.height = Math.round(base.height * scale) + 'px';
  await page.render({ canvas, viewport }).promise;
  return scale;
}

// ── Saving ───────────────────────────────────────────────────────────────────────

function appearance(ctx: PDFContext, box: Rect, ops: string, alpha?: number) {
  const resources = alpha !== undefined ? { ExtGState: { G0: { Type: 'ExtGState', CA: 1, ca: alpha, BM: 'Multiply' } } } : {};
  return ctx.register(ctx.stream((alpha !== undefined ? '/G0 gs\n' : '') + ops, { Type: 'XObject', Subtype: 'Form', BBox: box, Resources: resources }));
}
const bounds = (rects: Rect[]): Rect => [Math.min(...rects.map((r) => r[0])), Math.min(...rects.map((r) => r[1])), Math.max(...rects.map((r) => r[2])), Math.max(...rects.map((r) => r[3]))];
const n = (v: number) => (Math.round(v * 100) / 100).toString();

/** Writes the marks into the PDF: the original bytes without the app's old marks, plus the current ones. */
export async function savePdf(original: Uint8Array, pages: PdfPage[], marks: Marks, ink: Ink): Promise<Uint8Array> {
  const doc = await PDFDocument.load(original, { ignoreEncryption: true, updateMetadata: false });
  const ctx = doc.context;
  const list = doc.getPages();
  list.forEach((page) => {
    const annots = annotsOf(page);
    if (!annots) return;
    for (let i = annots.size() - 1; i >= 0; i--) { const d = annots.lookupMaybe(i, PDFDict); if (d && nameOf(d).startsWith(OURS)) annots.remove(i); }
  });
  const add = (p: number, dict: Record<string, unknown>) => list[p].node.addAnnot(ctx.register(ctx.obj(dict as never)));
  for (const [key, value] of Object.entries(marks)) {
    const [ps, , ss] = key.split(':');
    const p = +ps, s = +ss, sentence = pages[p]?.sentences?.[s];
    if (!sentence || !list[p]) continue;
    const box = bounds(sentence.rects);
    const quads = sentence.rects.flatMap(([x1, y1, x2, y2]) => [x1, y2, x2, y2, x1, y1, x2, y1]);
    const common = { Type: 'Annot', Rect: box, QuadPoints: quads, F: 4, T: PDFHexString.fromText('Asset Manager'), Contents: PDFHexString.fromText(sentence.text), M: PDFString.fromDate(new Date()) };
    if (value === 'ul') {
      const ops = '0.086 0.086 0.082 RG 0.8 w\n' + sentence.rects.map(([x1, y1, x2]) => `${n(x1)} ${n(y1 + 0.6)} m ${n(x2)} ${n(y1 + 0.6)} l S`).join('\n');
      add(p, { ...common, Subtype: 'Underline', C: [0.086, 0.086, 0.082], NM: PDFString.of(`${OURS}ul:${p}:${s}`), AP: { N: appearance(ctx, box, ops) } });
    } else {
      const colour = value.slice(3), c = COLORS[colour] || COLORS.geel;
      const ops = `${c.join(' ')} rg\n` + sentence.rects.map(([x1, y1, x2, y2]) => `${n(x1)} ${n(y1)} ${n(x2 - x1)} ${n(y2 - y1)} re f`).join('\n');
      add(p, { ...common, Subtype: 'Highlight', C: c, CA: 1, NM: PDFString.of(`${OURS}hl-${colour}:${p}:${s}`), AP: { N: appearance(ctx, box, ops, 1) } });
    }
  }
  for (const [ps, strokes] of Object.entries(ink)) {
    const p = +ps;
    if (!list[p] || !strokes.length) continue;
    strokes.forEach((stroke, k) => {
      if (stroke.length < 1) return;
      const pts = stroke.length === 1 ? [stroke[0], [stroke[0][0] + 0.1, stroke[0][1]] as [number, number]] : stroke;
      const box: Rect = [Math.min(...pts.map((q) => q[0])) - 2, Math.min(...pts.map((q) => q[1])) - 2, Math.max(...pts.map((q) => q[0])) + 2, Math.max(...pts.map((q) => q[1])) + 2];
      const ops = '0.086 0.086 0.082 RG 1.2 w 1 J 1 j\n' + pts.map((q, i) => `${n(q[0])} ${n(q[1])} ${i ? 'l' : 'm'}`).join(' ') + ' S';
      add(p, { Type: 'Annot', Subtype: 'Ink', Rect: box, InkList: [pts.flat()], C: [0.086, 0.086, 0.082], BS: { W: 1.2 }, F: 4,
        T: PDFHexString.fromText('Asset Manager'), NM: PDFString.of(`${OURS}ink:${p}:${k}`), AP: { N: appearance(ctx, box, ops) } });
    });
  }
  return doc.save({ updateFieldAppearances: false });
}
