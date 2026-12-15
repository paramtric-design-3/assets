// The library grid: 3D objecten, 2D objecten, Materialen, Templates and Bronnen. Markup from Main.dc.html in the
// Atelier app template; the cards come from the linked folders.
import * as At from '../components/atelier';
import { useDC } from '../dc/runtime';
import logo from '../brand/logo.svg';
import Logic from './Main.logic.js';
import './Main.css';

export function MainPage() {
  const v: any = useDC(Logic);
  return (
    <div className="p-main" style={{"minHeight": "100vh", "display": "flex", "flexWrap": "wrap", "background": "var(--surface-000)", "color": "var(--ink)", "fontFamily": "var(--font-sans)"}}>
      <aside className={`g-side ${v.sideClass ?? ""}`}>
        <div className="g-brand">
          <span className="g-logo">
            <img src={logo} alt="" />
            <span className="heading">
              Asset Manager
            </span>
          </span>
        </div>
        <div className="g-search">
          <At.Input icon="search" className="search-input" placeholder="Zoeken" value={v.searchQ} onChange={v.typeSearch} onKeyDown={v.searchKey} aria-label="Zoeken in bibliotheek" />
        </div>
        <At.SideNav items={v.nav} />
        <div className="g-collapse">
          <button type="button" className="g-collapse-btn" aria-label={v.sideLabel} title={v.sideLabel} aria-expanded={v.sideOpen} onClick={v.toggleSide}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M10 4L6 8l4 4" />
            </svg>
          </button>
        </div>
        <div className="g-foot" style={{"padding": "var(--space-3) var(--space-4) 0", "borderTop": "1px solid var(--line)"}}>
          <a href="#/instellingen" className="at-nav-item" style={{"justifyContent": "flex-start", "gap": "var(--space-2)"}}>
            <At.Icon name="settings" size="16" />
            <span>
              Instellingen
            </span>
          </a>
        </div>
      </aside>
      <main className="g-main">
        <header className="at-header g-head">
          <div>
            <span className="at-header-eyebrow">
              {v.eyebrow}
            </span>
            <h1 className="at-header-title">
              {v.title}
            </h1>
          </div>
          <div className="at-header-actions">
            <At.IconButton icon="refresh" label="Vernieuwen" onClick={v.refresh} />
            <At.IconButton icon="plus-circle" label={v.addLabel} onClick={v.add} />
            <At.IconButton icon="grid" label="Rasterweergave" aria-pressed="true" />
            <At.IconButton icon="sliders" label={v.sortLabel} aria-pressed={v.sortPressed} onClick={v.toggleSort} />
          </div>
        </header>
        <div className="g-bar">
          <div style={{"flex": "1 1 480px", "minWidth": "0"}}>
            <At.Tabs items={v.tabs} value={v.tab} onChange={v.pickTab} />
          </div>
          <span className="caption" style={{"color": "var(--ink-muted)", "paddingBottom": "var(--space-3)"}}>
            {v.caption}
          </span>
        </div>
        <div className="g-body">
          {v.empty ? (
            <div style={{"maxWidth": "520px", "display": "flex", "flexDirection": "column", "gap": "var(--space-3)"}}>
              <p className="body" style={{"margin": "0"}}>
                {v.emptyText}
              </p>
              <a href="#/instellingen" className="caption">
                Mappen koppelen in Instellingen
              </a>
            </div>
          ) : null}
          <div style={{"display": "grid", "gridTemplateColumns": "repeat(auto-fill, minmax(240px, 1fr))", "gap": "var(--space-8) var(--space-6)"}}>
            {(v.cards || []).map((c: any) => (
              <a key={c.key} href={c.href} onClick={c.open} className={c.cls} style={{"textDecoration": "none", "color": "inherit"}}>
                <At.ObjectCard name={c.name} meta={c.meta} image={c.image || undefined}>
                  {c.image ? null : (
                    <svg className="at-card-art" viewBox="0 0 120 90" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true">
                      <path d={c.art} />
                    </svg>
                  )}
                </At.ObjectCard>
              </a>
            ))}
          </div>
          <div style={{"marginTop": "var(--space-12)", "maxWidth": "440px"}}>
            <At.CtaPanel title={v.ctaTitle} className="cta-clear" action={v.cta} />
          </div>
        </div>
      </main>
    </div>
  );
}
