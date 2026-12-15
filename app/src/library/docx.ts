// Reads and writes .docx for the Bewerken screen.
// Reading turns word/document.xml into simple HTML (headings, paragraphs, lists, bold, italic, underline, highlight, alignment).
// Writing turns the editor's HTML back into a .docx with the docx library. Tables, images and fields are not edited here:
// `lossy` says when the original holds them, so the screen can save a copy instead of overwriting the file.
import JSZip from 'jszip';
import { AlignmentType, Document, HeadingLevel, LevelFormat, Packer, Paragraph, TextRun } from 'docx';

const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const MARK = 'rgba(22,22,21,0.14)';

export type DocxRead = { html: string; title: string; lossy: string[] };

const child = (el: Element, name: string) => Array.from(el.children).find((c) => c.localName === name) || null;
const val = (el: Element | null) => (el ? el.getAttributeNS(W, 'val') ?? el.getAttribute('w:val') : null);
const on = (el: Element | null) => !!el && !['0', 'false', 'none'].includes(val(el) || '');

export async function readDocx(bytes: ArrayBuffer): Promise<DocxRead> {
  const zip = await JSZip.loadAsync(bytes);
  const xml = await zip.file('word/document.xml')?.async('string');
  if (!xml) throw new Error('Dit bestand is geen geldig .docx-document.');
  const parse = (s: string) => new DOMParser().parseFromString(s, 'application/xml');
  const doc = parse(xml);
  const styles = await zip.file('word/styles.xml')?.async('string');
  const numbering = await zip.file('word/numbering.xml')?.async('string');
  const core = await zip.file('docProps/core.xml')?.async('string');

  // Style id → HTML heading level, from the style name. Word's "Heading 1" is the editor's h2 (its largest heading),
  // "Title" is h1. A list style ("List Bullet", "Lijstnummering") makes a list item, also without numbering on the paragraph.
  const heading: Record<string, number> = {}, styleList: Record<string, string> = {}, styleNum: Record<string, string> = {};
  if (styles) for (const st of Array.from(parse(styles).getElementsByTagNameNS(W, 'style'))) {
    const id = st.getAttributeNS(W, 'styleId') || st.getAttribute('w:styleId') || '';
    const name = (val(child(st, 'name')) || id).toLowerCase();
    const m = name.match(/^(?:heading|kop)\s*(\d)$/);
    if (m) heading[id] = Math.min(4, Number(m[1]) + 1);
    else if (name === 'title' || name === 'titel') heading[id] = 1;
    const ppr = child(st, 'pPr'), num = ppr && child(ppr, 'numPr');
    if (num && val(child(num, 'numId'))) styleNum[id] = val(child(num, 'numId')) || '';
    else if (/list bullet|lijst ?opsomming/.test(name)) styleList[id] = 'ul';
    else if (/list number|lijst ?nummering/.test(name)) styleList[id] = 'ol';
  }
  // numId → ordered or not.
  const ordered: Record<string, boolean> = {};
  if (numbering) {
    const n = parse(numbering), abs: Record<string, boolean> = {};
    for (const a of Array.from(n.getElementsByTagNameNS(W, 'abstractNum'))) {
      const lvl = a.getElementsByTagNameNS(W, 'lvl')[0];
      abs[a.getAttributeNS(W, 'abstractNumId') || a.getAttribute('w:abstractNumId') || ''] = !!lvl && val(child(lvl, 'numFmt')) !== 'bullet';
    }
    for (const num of Array.from(n.getElementsByTagNameNS(W, 'num')))
      ordered[num.getAttributeNS(W, 'numId') || num.getAttribute('w:numId') || ''] = abs[val(child(num, 'abstractNumId')) || ''] ?? false;
  }

  const lossy = new Set<string>();
  const runs = (p: Element) => {
    let out = '';
    const walk = (el: Element) => {
      for (const c of Array.from(el.children)) {
        if (c.localName === 'r') {
          const pr = child(c, 'rPr');
          let text = '';
          for (const t of Array.from(c.children)) {
            if (t.localName === 't') text += esc(t.textContent || '');
            else if (t.localName === 'tab') text += '&emsp;';
            else if (t.localName === 'br' || t.localName === 'cr') text += '<br>';
            else if (t.localName === 'drawing' || t.localName === 'pict' || t.localName === 'object') lossy.add('afbeeldingen');
          }
          if (!text) continue;
          if (pr) {
            if (on(child(pr, 'b'))) text = '<b>' + text + '</b>';
            if (on(child(pr, 'i'))) text = '<i>' + text + '</i>';
            if (on(child(pr, 'u'))) text = '<u>' + text + '</u>';
            const shd = child(pr, 'shd');
            if (on(child(pr, 'highlight')) || (shd && (shd.getAttributeNS(W, 'fill') || shd.getAttribute('w:fill') || 'auto') !== 'auto'))
              text = '<span style="background-color: ' + MARK + '">' + text + '</span>';
          }
          out += text;
        } else if (c.localName === 'hyperlink' || c.localName === 'ins' || c.localName === 'smartTag' || c.localName === 'sdtContent' || c.localName === 'sdt' || c.localName === 'fldSimple') walk(c);
        else if (c.localName === 'fldChar' || c.localName === 'instrText') lossy.add('velden');
      }
    };
    walk(p);
    return out;
  };

  const parts: string[] = [];
  let list: { tag: string; items: string[] } | null = null;
  const flush = () => { if (list) { parts.push('<' + list.tag + '>' + list.items.join('') + '</' + list.tag + '>'); list = null; } };
  const para = (p: Element) => {
    const pr = child(p, 'pPr');
    const style = val(pr && child(pr, 'pStyle')) || '';
    const jc = val(pr && child(pr, 'jc'));
    const align = jc === 'center' ? ' style="text-align: center"' : jc === 'right' || jc === 'end' ? ' style="text-align: right"' : jc === 'both' ? ' style="text-align: justify"' : '';
    const numPr = pr && child(pr, 'numPr');
    const inner = runs(p);
    const numId = numPr && on(child(numPr, 'numId')) ? val(child(numPr, 'numId')) || '' : styleNum[style] || '';
    if (numId || styleList[style]) {
      const tag = numId ? (ordered[numId] ? 'ol' : 'ul') : styleList[style];
      if (!list || list.tag !== tag) { flush(); list = { tag, items: [] }; }
      list.items.push('<li' + align + '>' + (inner || '<br>') + '</li>');
      return;
    }
    flush();
    const h = heading[style];
    const tag = h ? 'h' + h : 'p';
    parts.push('<' + tag + align + '>' + (inner || '<br>') + '</' + tag + '>');
  };
  const body = doc.getElementsByTagNameNS(W, 'body')[0];
  const block = (el: Element) => {
    for (const c of Array.from(el.children)) {
      if (c.localName === 'p') para(c);
      else if (c.localName === 'tbl') {
        lossy.add('tabellen');
        // A table is shown as its cells' paragraphs, so its text stays readable.
        for (const p of Array.from(c.getElementsByTagNameNS(W, 'p'))) para(p);
      } else if (c.localName === 'sdt') { const content = child(c, 'sdtContent'); if (content) block(content); }
    }
  };
  if (body) block(body);
  flush();

  let title = '';
  if (core) title = parse(core).getElementsByTagNameNS('http://purl.org/dc/elements/1.1/', 'title')[0]?.textContent || '';
  return { html: parts.join('') || '<p><br></p>', title, lossy: Array.from(lossy) };
}

type RunOpts = { bold?: boolean; italics?: boolean; underline?: boolean; mark?: boolean };

function runsOf(node: Node, opts: RunOpts, out: TextRun[], font: string, size: number) {
  for (const c of Array.from(node.childNodes)) {
    if (c.nodeType === 3) {
      const text = (c.textContent || '').replace(/ /g, '\t').replace(/\s+/g, (m) => (m.includes('\t') ? '\t' : ' '));
      if (text) out.push(new TextRun({ text, font, size, bold: opts.bold, italics: opts.italics, underline: opts.underline ? {} : undefined, highlight: opts.mark ? 'lightGray' : undefined }));
      continue;
    }
    if (c.nodeType !== 1) continue;
    const el = c as HTMLElement, tag = el.tagName.toLowerCase();
    if (tag === 'br') { out.push(new TextRun({ break: 1, font, size })); continue; }
    const st = el.style || ({} as CSSStyleDeclaration);
    const bg = st.backgroundColor;
    runsOf(el, {
      bold: opts.bold || tag === 'b' || tag === 'strong' || st.fontWeight === 'bold' || Number(st.fontWeight) >= 600,
      italics: opts.italics || tag === 'i' || tag === 'em' || st.fontStyle === 'italic',
      underline: opts.underline || tag === 'u' || (st.textDecoration || '').includes('underline') || (st.textDecorationLine || '').includes('underline'),
      mark: opts.mark || tag === 'mark' || (!!bg && bg !== 'transparent' && bg !== 'rgba(0, 0, 0, 0)'),
    }, out, font, size);
  }
}

const alignOf = (el: HTMLElement) => {
  const a = el.style?.textAlign || el.getAttribute('align') || '';
  return a === 'center' ? AlignmentType.CENTER : a === 'right' ? AlignmentType.RIGHT : a === 'justify' ? AlignmentType.JUSTIFIED : undefined;
};

/** Turns the editor's pages into .docx bytes. */
export async function writeDocx(pages: HTMLElement[], o: { title: string; font: string; sizePt: number }): Promise<Uint8Array> {
  const size = Math.round(o.sizePt * 2), font = o.font;
  const paras: Paragraph[] = [];
  let listNo = 0;
  const heading = (tag: string) => (tag === 'h1' ? HeadingLevel.TITLE : tag === 'h2' ? HeadingLevel.HEADING_1 : tag === 'h3' ? HeadingLevel.HEADING_2 : tag === 'h4' ? HeadingLevel.HEADING_3 : undefined);
  const add = (el: HTMLElement, extra: Record<string, unknown> = {}) => {
    const children: TextRun[] = [];
    runsOf(el, {}, children, font, size);
    paras.push(new Paragraph({ children, heading: heading(el.tagName.toLowerCase()), alignment: alignOf(el), ...extra }));
  };
  const block = (node: Node) => {
    for (const c of Array.from(node.childNodes)) {
      if (c.nodeType === 3) { if ((c.textContent || '').trim()) { const span = document.createElement('p'); span.textContent = c.textContent; add(span); } continue; }
      if (c.nodeType !== 1) continue;
      const el = c as HTMLElement, tag = el.tagName.toLowerCase();
      if (tag === 'ul' || tag === 'ol') {
        const instance = listNo++;
        for (const li of Array.from(el.children) as HTMLElement[])
          add(li, tag === 'ul' ? { bullet: { level: 0 } } : { numbering: { reference: 'ordered', level: 0, instance } });
      } else if (['div', 'section', 'blockquote'].includes(tag) && Array.from(el.children).some((k) => /^(P|H\d|UL|OL|DIV)$/.test(k.tagName))) block(el);
      else add(el);
    }
  };
  pages.forEach(block);
  const doc = new Document({
    title: o.title,
    creator: 'Asset Manager',
    styles: { default: { document: { run: { font, size } } } },
    numbering: { config: [{ reference: 'ordered', levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.START, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] }] },
    sections: [{ properties: { page: { margin: { top: 1134, bottom: 1134, left: 1247, right: 1247 } } }, children: paras.length ? paras : [new Paragraph('')] }],
  });
  return new Uint8Array(await (await Packer.toBlob(doc)).arrayBuffer());
}

/** Splits HTML blocks over pages of the given content height, measured in a hidden copy of a page. */
export function paginate(html: string, sample: HTMLElement): string[] {
  const box = sample.cloneNode(false) as HTMLElement;
  box.removeAttribute('id');
  Object.assign(box.style, { position: 'absolute', left: '-10000px', top: '0', visibility: 'hidden', minHeight: '0', height: 'auto' });
  document.body.appendChild(box);
  const cs = getComputedStyle(box);
  const limit = Math.max(200, parseFloat(getComputedStyle(sample).minHeight) - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom));
  const holder = document.createElement('div');
  holder.innerHTML = html;
  const pages: string[] = [];
  let cur: string[] = [];
  const height = () => box.scrollHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  for (const el of Array.from(holder.children)) {
    box.insertAdjacentHTML('beforeend', el.outerHTML);
    if (height() > limit && cur.length) {
      pages.push(cur.join(''));
      cur = [];
      box.innerHTML = el.outerHTML;
    }
    cur.push(el.outerHTML);
  }
  if (cur.length) pages.push(cur.join(''));
  box.remove();
  return pages.length ? pages : ['<p><br></p>'];
}
