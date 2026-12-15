import JSZip from 'jszip';
import { splitSentences } from './text';

/** An e-book in the reader: the chapters in reading order, each split into paragraphs of sentences, as the
 * template's reader shows a chapter. Pictures and styling of the book are left out; the reader sets the type. */
export type Chapter = { title: string; paras: string[][] };

const BLOCKS = 'p, li, h1, h2, h3, h4, h5, h6, blockquote, dd, dt, figcaption, pre, td';

function resolve(base: string, href: string) {
  const parts = (base.includes('/') ? base.slice(0, base.lastIndexOf('/') + 1) : '').concat(decodeURIComponent(href.split('#')[0])).split('/');
  const out: string[] = [];
  for (const p of parts) { if (p === '..') out.pop(); else if (p && p !== '.') out.push(p); }
  return out.join('/');
}

export async function openEpub(bytes: ArrayBuffer): Promise<{ title: string; chapters: Chapter[] }> {
  const zip = await JSZip.loadAsync(bytes);
  const xml = (s: string, type: DOMParserSupportedType = 'application/xml') => new DOMParser().parseFromString(s, type);
  const containerFile = zip.file('META-INF/container.xml');
  if (!containerFile) throw new Error('Dit is geen geldig EPUB-bestand');
  const opfPath = xml(await containerFile.async('text')).querySelector('rootfile')?.getAttribute('full-path') || '';
  const opfFile = zip.file(opfPath);
  if (!opfFile) throw new Error('Dit EPUB-bestand mist zijn inhoudsopgave');
  const opf = xml(await opfFile.async('text'));
  const title = opf.getElementsByTagNameNS('*', 'title')[0]?.textContent?.trim() || '';
  const manifest = new Map<string, string>();
  opf.querySelectorAll('manifest > item').forEach((i) => manifest.set(i.getAttribute('id') || '', i.getAttribute('href') || ''));
  const chapters: Chapter[] = [];
  for (const ref of Array.from(opf.querySelectorAll('spine > itemref'))) {
    const href = manifest.get(ref.getAttribute('idref') || '');
    if (!href) continue;
    const file = zip.file(resolve(opfPath, href));
    if (!file) continue;
    const page = xml(await file.async('text'), 'application/xhtml+xml');
    const doc = page.querySelector('parsererror') ? xml(await file.async('text'), 'text/html') : page;
    const blocks = Array.from(doc.querySelectorAll(BLOCKS)).filter((el) => !el.querySelector(BLOCKS));
    const paras = blocks.map((el) => splitSentences(el.textContent || '')).filter((p) => p.length);
    if (!paras.length) continue;
    const heading = doc.querySelector('h1, h2, h3')?.textContent?.replace(/\s+/g, ' ').trim();
    const name = heading || doc.querySelector('title')?.textContent?.trim() || 'Hoofdstuk ' + (chapters.length + 1);
    // The heading is shown above the chapter; leave it out of the text.
    if (heading && paras[0].join(' ') === heading) paras.shift();
    chapters.push({ title: name, paras });
  }
  if (!chapters.length) throw new Error('Er staat geen tekst in dit e-book');
  return { title, chapters };
}
