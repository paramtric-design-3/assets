// The "Tools — snelkoppelingen naar websites en programma's" screen. Markup from Tools.dc.html in the Atelier app template, one to one.
import { Fragment } from 'react';
import * as At from '../components/atelier';
import { useDC } from '../dc/runtime';
import logo from '../brand/logo.svg';
import Logic from './Tools.logic.js';
import './Tools.css';

export function ToolsPage() {
  const v: any = useDC(Logic);
  return (
    <div className="p-tools" style={{"minHeight": "100vh", "display": "flex", "flexWrap": "wrap", "background": "var(--surface-000)", "color": "var(--ink)", "fontFamily": "var(--font-sans)"}}>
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
          <At.Input icon="search" className="search-input" placeholder="Zoeken" value={v.searchQ} onChange={v.typeSearch} onKeyDown={v.searchKey} aria-label="Zoeken" />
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
              {v.countLabel}
            </span>
            <h1 className="at-header-title">
              Tools
            </h1>
          </div>
        </header>
        <div className="g-body">
          <div style={{"display": "flex", "flexWrap": "wrap", "alignItems": "flex-start", "justifyContent": "space-between", "gap": "var(--space-12)"}}>
            <div style={{"flex": "1 1 560px", "maxWidth": "760px", "display": "grid", "gridTemplateColumns": "repeat(2, minmax(0, 1fr))", "gap": "var(--grid-inset)"}}>
              {(v.tiles || []).map((t: any, t__i: number) => (
                <Fragment key={t__i}>
                  <button type="button" className="tile" aria-pressed={t?.pressed} onClick={t?.pick}>
                    <span style={{"fontSize": "36px", "lineHeight": "38px", "fontWeight": "400", "letterSpacing": "-0.025em"}}>
                      {t?.name}
                    </span>
                    <span style={{"display": "flex", "alignItems": "flex-end", "justifyContent": "space-between", "gap": "var(--space-3)", "marginTop": "var(--space-6)"}}>
                      <span className="micro" style={{"textTransform": "uppercase", "opacity": ".8"}}>
                        {t?.kind}
                      </span>
                      {t?.isWeb ? (
                        <>
                          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M6 18L18 6M8 6h10v10" />
                          </svg>
                        </>
                      ) : null}
                      {t?.isApp ? (
                        <>
                          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <rect x="3.5" y="5" width="17" height="12" rx="1" />
                            <path d="M9 20h6M12 17v3" />
                          </svg>
                        </>
                      ) : null}
                    </span>
                  </button>
                </Fragment>
              ))}
              <button type="button" className="tile tile-add" aria-pressed={v.addPressed} onClick={v.startAdd}>
                <span style={{"fontSize": "36px", "lineHeight": "38px", "fontWeight": "400", "letterSpacing": "-0.025em"}}>
                  Nieuwe tool
                </span>
                <span style={{"display": "flex", "justifyContent": "flex-end", "marginTop": "var(--space-6)"}}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true">
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </span>
              </button>
            </div>
            <aside aria-label="Details" style={{"flex": "0 1 280px", "minWidth": "240px", "display": "flex", "flexDirection": "column", "gap": "var(--space-4)"}}>
              {v.showDetail ? (
                <>
                  <div style={{"display": "flex", "flexDirection": "column", "gap": "var(--space-4)"}}>
                    <div style={{"display": "flex", "flexDirection": "column", "gap": "2px"}}>
                      <span className="label">
                        {v.sel?.name}
                      </span>
                      <span className="caption" style={{"color": "var(--ink-muted)"}}>
                        {v.sel?.kindLong}
                      </span>
                    </div>
                    <span className="numeric" style={{"fontSize": "12px", "lineHeight": "16px", "color": "var(--ink-muted)", "overflowWrap": "anywhere"}}>
                      {v.sel?.target}
                    </span>
                    <div style={{"display": "flex", "flexDirection": "column"}}>
                      <button type="button" className="act" onClick={v.openSel}>
                        {v.sel?.openLabel}
                      </button>
                      <button type="button" className="act" onClick={v.editSel}>
                        Bewerken
                      </button>
                      <button type="button" className="act" onClick={v.moveUp}>
                        Naar voren
                      </button>
                      <button type="button" className="act" onClick={v.removeSel}>
                        Verwijderen
                      </button>
                    </div>
                    {v.hasNotice ? (
                      <>
                        <span className="caption" style={{"color": "var(--ink-muted)"}}>
                          {v.notice}
                        </span>
                      </>
                    ) : null}
                  </div>
                </>
              ) : null}
              {v.showForm ? (
                <>
                  <form style={{"display": "flex", "flexDirection": "column", "gap": "var(--space-4)"}} onSubmit={v.submit}>
                    <span className="label">
                      {v.formTitle}
                    </span>
                    <div className="at-field">
                      <label className="at-field-label" htmlFor="t-name">
                        Naam op de knop
                      </label>
                      <At.Input id="t-name" placeholder="Bijvoorbeeld Rhino 8" value={v.fName} onChange={v.typeName} />
                    </div>
                    <div className="at-field">
                      <span className="at-field-label">
                        Koppelen aan
                      </span>
                      <div role="group" aria-label="Koppelen aan" style={{"display": "flex", "gap": "2px"}}>
                        <button type="button" className="seg" aria-pressed={v.webPressed} onClick={v.pickWeb}>
                          Website
                        </button>
                        <button type="button" className="seg" aria-pressed={v.appPressed} onClick={v.pickApp}>
                          Programma
                        </button>
                      </div>
                    </div>
                    <div className="at-field">
                      <label className="at-field-label" htmlFor="t-target">
                        {v.targetLabel}
                      </label>
                      <At.Input id="t-target" placeholder={v.targetPlaceholder} value={v.fTarget} onChange={v.typeTarget} />
                      <span className="at-field-hint">
                        {v.targetHint}
                      </span>
                    </div>
                    {v.hasError ? (
                      <>
                        <span className="at-field-error">
                          {v.error}
                        </span>
                      </>
                    ) : null}
                    <div style={{"display": "flex", "gap": "var(--space-2)"}}>
                      <At.Button variant="primary" iconRight={v.none} onClick={v.submit}>
                        {v.submitLabel}
                      </At.Button>
                      <At.Button variant="ghost" onClick={v.cancel}>
                        Annuleren
                      </At.Button>
                    </div>
                  </form>
                </>
              ) : null}
            </aside>
          </div>
        </div>
      </main>
    </div>
  );
}
