/** Splits running text into sentences: after . ! ? or … followed by a space and a capital, a digit or a quote. */
export function splitSentences(text: string): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const out: string[] = [];
  let start = 0;
  const re = /[.!?…]+["'”’)\]]*\s+(?=[A-ZÀ-ÖØ-Þ0-9"'“‘(\[])/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(clean))) {
    const end = m.index + m[0].length;
    const sentence = clean.slice(start, end).trim();
    // Keep abbreviations such as "bijv." and "o.a." in the sentence.
    if (/\b(bijv|o\.a|m\.a\.w|d\.w\.z|nl|vgl|ca|nr|fig|dhr|mevr|dr|ir|ing|prof|st|blz|resp|evt)\.$/i.test(sentence)) continue;
    out.push(sentence);
    start = end;
  }
  const rest = clean.slice(start).trim();
  if (rest) out.push(rest);
  return out;
}
