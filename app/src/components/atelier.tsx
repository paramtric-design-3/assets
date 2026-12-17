/* The Atelier design system components, ported one to one from the design system's bundle.js (format 4), so the
 * app renders the same markup and classes as the Atelier app template. Styles: design/components.css. */
import { Children, cloneElement, createElement, isValidElement, useRef, useState, type ReactElement, type ReactNode } from 'react';

type P = Record<string, any>;
const cx = (...a: unknown[]) => a.filter(Boolean).join(' ');
function omit(o: P, keys: string[]) { const r: P = {}; for (const k in o) if (Object.prototype.hasOwnProperty.call(o, k) && !keys.includes(k)) r[k] = o[k]; return r; }

export const PATHS: Record<string, string[]> = {
  search: ['M9 15.5a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13z', 'M13.8 13.8l3.7 3.7'],
  plus: ['M10 4v12', 'M4 10h12'],
  'plus-circle': ['M10 17.5a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15z', 'M10 6.8v6.4', 'M6.8 10h6.4'],
  refresh: ['M16.5 10a6.5 6.5 0 1 1-1.9-4.6', 'M16.5 3.5v3.5H13'],
  grid: ['M3.5 3.5h5v5h-5z', 'M11.5 3.5h5v5h-5z', 'M3.5 11.5h5v5h-5z', 'M11.5 11.5h5v5h-5z'],
  list: ['M3.5 5h13', 'M3.5 10h13', 'M3.5 15h13'],
  sliders: ['M5 3v14', 'M10 3v14', 'M15 3v14', 'M3.5 7h3', 'M8.5 13h3', 'M13.5 8.5h3'],
  'arrow-right': ['M4 10h12', 'M11.5 5.5L16 10l-4.5 4.5'],
  'arrow-left': ['M16 10H4', 'M8.5 5.5L4 10l4.5 4.5'],
  'chevron-down': ['M5.5 8l4.5 4.5L14.5 8'],
  'chevron-right': ['M8 5.5l4.5 4.5L8 14.5'],
  close: ['M5 5l10 10', 'M15 5L5 15'],
  check: ['M4.5 10.5l3.5 3.5 7.5-8'],
  download: ['M10 3.5v9', 'M6 9l4 4 4-4', 'M4 16.5h12'],
  more: ['M4.5 10h.01', 'M10 10h.01', 'M15.5 10h.01'],
  folder: ['M2.5 5.5a1 1 0 0 1 1-1h4l1.5 2h7.5a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1z'],
  cube: ['M10 2.5l6.5 3.75v7.5L10 17.5l-6.5-3.75v-7.5z', 'M3.5 6.25L10 10l6.5-3.75', 'M10 10v7.5'],
  layers: ['M10 3l7 3.5-7 3.5-7-3.5z', 'M3 10l7 3.5 7-3.5', 'M3 13.5L10 17l7-3.5'],
  settings: ['M10 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z', 'M10 2.5v2', 'M10 15.5v2', 'M2.5 10h2', 'M15.5 10h2', 'M4.7 4.7l1.4 1.4', 'M13.9 13.9l1.4 1.4', 'M4.7 15.3l1.4-1.4', 'M13.9 6.1l1.4-1.4'],
  file: ['M5 2.5h6.5L15 6v11.5H5z', 'M11.5 2.5V6H15'],
  user: ['M10 9.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M4 17c.8-3 3.2-4.5 6-4.5s5.2 1.5 6 4.5'],
};
export const ICON_NAMES = Object.keys(PATHS);

export function Icon(p: P) {
  const size = p.size || 20, d = PATHS[p.name] || PATHS.more;
  return (
    <svg className={cx('at-icon', p.className)} width={size} height={size} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={p.strokeWidth || 1.5}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden={p['aria-label'] ? undefined : 'true'} role={p['aria-label'] ? 'img' : undefined} aria-label={p['aria-label']}>
      {d.map((x, i) => <path key={i} d={x} />)}
    </svg>
  );
}

export function Button(p: P) {
  const variant = p.variant || 'secondary', size = p.size || 'md';
  const rest = omit(p, ['variant', 'size', 'icon', 'iconRight', 'block', 'className', 'children', 'as']);
  const tag = p.as || (p.href ? 'a' : 'button');
  if (tag === 'button' && !rest.type) rest.type = 'button';
  rest.className = cx('at-btn', 'at-btn-' + variant, size === 'sm' && 'at-btn-sm', p.block && 'at-btn-block', p.className);
  const right = p.iconRight === undefined && variant === 'primary' ? 'arrow-right' : p.iconRight;
  return createElement(tag, rest, p.icon ? <Icon name={p.icon} size={size === 'sm' ? 16 : 18} /> : null, p.children, right ? <Icon name={right} size={size === 'sm' ? 14 : 16} /> : null);
}

export function IconButton(p: P) {
  const rest = omit(p, ['icon', 'variant', 'size', 'className', 'label']);
  rest.type = rest.type || 'button';
  rest['aria-label'] = p.label || p['aria-label'];
  rest.title = rest.title || rest['aria-label'];
  rest.className = cx('at-iconbtn', p.variant === 'outline' && 'at-iconbtn-outline', p.size === 'sm' && 'at-iconbtn-sm', p.className);
  return <button {...rest}><Icon name={p.icon} size={p.size === 'sm' ? 16 : 20} /></button>;
}

export function Input(p: P) {
  const rest = omit(p, ['icon', 'invalid', 'className', 'suffix']);
  return (
    <div className={cx('at-input', p.invalid && 'at-input-invalid', p.className)}>
      {p.icon ? <Icon name={p.icon} size={16} /> : null}
      <input aria-invalid={p.invalid ? 'true' : undefined} {...rest} />
      {p.suffix ? <span className="at-field-hint">{p.suffix}</span> : null}
    </div>
  );
}

export function Select(p: P) {
  const rest = omit(p, ['options', 'className']);
  return (
    <div className={cx('at-input', p.className)}>
      <select {...rest}>
        {(p.options || []).map((o: any) => { const v = typeof o === 'string' ? o : o.value; return <option key={v} value={v}>{typeof o === 'string' ? o : o.label}</option>; })}
      </select>
      <Icon name="chevron-down" size={16} />
    </div>
  );
}

let fid = 0;
export function Field(p: P) {
  const idRef = useRef<string | null>(null);
  if (!idRef.current) idRef.current = 'at-f' + (++fid);
  const id = p.id || idRef.current;
  const only = Children.count(p.children) === 1 ? Children.toArray(p.children)[0] : null;
  const child = only && isValidElement(only)
    ? cloneElement(only as ReactElement<P>, { id, invalid: !!p.error, 'aria-describedby': (p.hint || p.error) ? id + '-d' : undefined })
    : p.children;
  return (
    <div className={cx('at-field', p.className)}>
      <label className="at-field-label" htmlFor={id}>{p.label}</label>
      {child}
      {p.error ? <span className="at-field-error" id={id + '-d'}>{p.error}</span> : p.hint ? <span className="at-field-hint" id={id + '-d'}>{p.hint}</span> : null}
    </div>
  );
}

export function Checkbox(p: P) {
  const rest = omit(p, ['label', 'className']);
  return <label className={cx('at-check', p.className)}><input type="checkbox" {...rest} />{p.label}</label>;
}

export function Toggle(p: P) {
  const [own, setOwn] = useState(!!p.defaultChecked);
  const on = p.checked !== undefined ? p.checked : own;
  const flip = () => { if (p.checked === undefined) setOwn(!on); if (p.onChange) p.onChange(!on); };
  return (
    <label className={cx('at-toggle', p.className)}>
      <button type="button" role="switch" aria-checked={on ? 'true' : 'false'} onClick={flip} disabled={p.disabled} />{p.label}
    </label>
  );
}

/** Product colours of real fabrics, for Swatch only. They are material data, not interface colours. */
const MAT: Record<string, string> = { linen: '#e9e4d8', walnut: '#6b3a26', navy: '#1f2a44', ochre: '#b8892f', steel: '#9a9b98' };

export function Tag(p: P) {
  return <span className={cx('at-tag', p.solid && 'at-tag-solid', p.className)}>{p.color ? <span className="at-tag-mark" style={{ background: p.color }} /> : null}{p.children}</span>;
}

export function Tabs(p: P) {
  const items: any[] = p.items || [];
  const [own, setOwn] = useState(p.defaultValue || (items[0] && (items[0].value || items[0])));
  const cur = p.value !== undefined ? p.value : own;
  return (
    <div className={cx('at-tabs', p.className)} role="tablist">
      {items.map((it) => {
        const v = it.value || it, l = it.label || it;
        return <button key={v} type="button" role="tab" className="at-tab" aria-selected={v === cur ? 'true' : 'false'} onClick={() => { setOwn(v); if (p.onChange) p.onChange(v); }}>{l}</button>;
      })}
    </div>
  );
}

export function SectionLabel(p: P) {
  return <div className={cx('at-section', p.className)}><span>{p.children}</span>{p.aside ? <small>{p.aside}</small> : null}</div>;
}

export function SpecTable(p: P) {
  return (
    <table className={cx('at-spec', p.compact && 'at-spec-compact', p.className)}>
      <tbody>{(p.rows || []).map((r: ReactNode[], i: number) => <tr key={i}><th scope="row">{r[0]}</th><td>{r[1]}</td></tr>)}</tbody>
    </table>
  );
}

export function LineItems(p: P) {
  const cur = p.currency || '€ ';
  const fmt = (n: number) => cur + Number(n).toLocaleString(p.locale || 'nl-NL', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const items: any[] = p.items || [];
  const rate = p.vatRate === undefined ? 0.21 : p.vatRate;
  const sub = items.reduce((a, it) => a + it.qty * it.price, 0), vat = sub * rate;
  return (
    <table className={cx('at-lines', p.className)}>
      <thead><tr><th>Omschrijving</th><th className="r">Aantal</th><th className="r">Prijs</th><th className="r">Bedrag</th></tr></thead>
      <tbody>{items.map((it, i) => <tr key={i}><td>{it.label}</td><td className="r">{it.qty}</td><td className="r">{fmt(it.price)}</td><td className="r">{fmt(it.qty * it.price)}</td></tr>)}</tbody>
      <tfoot>
        <tr><td colSpan={3} className="r">Subtotaal</td><td className="r">{fmt(sub)}</td></tr>
        <tr><td colSpan={3} className="r">{'Btw ' + Math.round(rate * 100) + '%'}</td><td className="r">{fmt(vat)}</td></tr>
        <tr className="total"><td colSpan={3} className="r">Totaal</td><td className="r">{fmt(sub + vat)}</td></tr>
      </tfoot>
    </table>
  );
}

export function Swatch(p: P) {
  const bg = p.color || MAT[p.material] || MAT.linen;
  return <div className={cx('at-swatch', p.className)}><div className="at-swatch-chip" style={{ background: bg }} /><div className="at-swatch-name"><b>{p.name}</b>{p.code}</div></div>;
}

export function ObjectCard(p: P) {
  const rest = omit(p, ['name', 'meta', 'image', 'art', 'badge', 'className', 'children']);
  return createElement(p.href ? 'a' : 'div', { className: cx('at-card', p.className), tabIndex: p.href ? undefined : 0, ...rest },
    <div className="at-card-well">{p.badge ? <span className="at-card-badge">{p.badge}</span> : null}{p.image ? <img src={p.image} alt="" /> : p.art || p.children || null}</div>,
    <div><div className="at-card-name">{p.name}</div>{p.meta ? <div className="at-card-meta">{p.meta}</div> : null}</div>);
}

// Groups with sub-items open and close on a click; which groups are open is remembered between screens.
const NAV_OPEN_KEY = 'asset-manager.nav-open';
function readOpen(): string[] {
  try { const v = JSON.parse(localStorage.getItem(NAV_OPEN_KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
}

export function SideNav(p: P) {
  const [open, setOpen] = useState<string[]>(readOpen);
  const toggle = (key: string) => {
    const next = open.includes(key) ? open.filter((k) => k !== key) : open.concat(key);
    setOpen(next);
    try { localStorage.setItem(NAV_OPEN_KEY, JSON.stringify(next)); } catch { /* not kept */ }
  };
  return (
    <nav className={cx('at-nav', p.className)} aria-label={p.label || 'Hoofdnavigatie'}>
      {p.header || null}
      {(p.items || []).map((it: any, i: number) => {
        const key = String(it.label);
        const kids = it.children && it.children.length ? it.children : null;
        const isOpen = !!kids && open.includes(key);
        const holdsCurrent = !!kids && kids.some((c: any) => c.current);
        const subId = 'nav-sub-' + i;
        const label = <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>{it.icon ? <Icon name={it.icon} size={16} /> : null}{it.label}</span>;
        return (
          <div key={i} className="at-nav-group">
            {kids ? (
              <button type="button" className="at-nav-item at-nav-toggle" aria-expanded={isOpen} aria-controls={subId} data-current={holdsCurrent && !isOpen ? 'true' : undefined} onClick={() => toggle(key)}>
                {label}
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {it.count !== undefined ? <span className="at-nav-count">{it.count}</span> : null}
                  <svg className="at-nav-chevron" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4.5 3l3 3-3 3" /></svg>
                </span>
              </button>
            ) : (
              <a className="at-nav-item" href={it.href || '#'} aria-current={it.current ? 'page' : undefined} onClick={it.onClick}>
                {label}
                {it.count !== undefined ? <span className="at-nav-count">{it.count}</span> : null}
              </a>
            )}
            {kids ? (
              <div className="at-nav-sub" id={subId} hidden={!isOpen}>
                {kids.map((c: any, j: number) => <a key={j} className="at-nav-subitem" href={c.href || '#'} aria-current={c.current ? 'page' : undefined} onClick={c.onClick}>{c.label}</a>)}
              </div>
            ) : null}
          </div>
        );
      })}
    </nav>
  );
}

export function PageHeader(p: P) {
  return (
    <header className={cx('at-header', p.className)}>
      <div>{p.eyebrow ? <span className="at-header-eyebrow">{p.eyebrow}</span> : null}<h1 className="at-header-title">{p.title}</h1></div>
      {p.actions ? <div className="at-header-actions">{p.actions}</div> : null}
    </header>
  );
}

export function CtaPanel(p: P) {
  return <section className={cx('at-cta', p.className)}><h2>{p.title}</h2>{p.action || null}</section>;
}

export function Dialog(p: P) {
  if (p.open === false) return null;
  return (
    <div className={cx('at-dialog-scrim', p.inline && 'at-inline')}>
      <div className="at-dialog" role="dialog" aria-modal="true" aria-label={p.title}>
        <div className="at-dialog-head"><h2>{p.title}</h2><IconButton icon="close" label="Sluiten" size="sm" onClick={p.onClose} /></div>
        <div className="at-dialog-body">{p.children}</div>
        {p.footer ? <div className="at-dialog-foot">{p.footer}</div> : null}
      </div>
    </div>
  );
}
