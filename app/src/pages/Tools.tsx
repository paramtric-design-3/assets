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
          <At.Input icon="search" className="search-input" placeholder="Zoeken" aria-label="Zoeken" value={v.searchQ} onChange={v.typeSearch} onKeyDown={v.searchKey} />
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
          <div style={{"display": "flex", "flexWrap": "wrap", "alignItems": "center", "justifyContent": "space-between", "gap": "var(--space-4)", "paddingBottom": "var(--space-6)"}}>
            <p className="body-sm" style={{"margin": "0", "maxWidth": "60ch", "color": "var(--ink-muted)"}}>
              {v.intro}
            </p>
            <div role="group" aria-label="Weergave" style={{"display": "flex", "gap": "2px"}}>
              <button type="button" className="seg" aria-pressed={v.usePressed} onClick={v.pickUse}>
                Gebruiken
              </button>
              <button type="button" className="seg" aria-pressed={v.editPressed} onClick={v.pickEdit}>
                Bewerken
              </button>
            </div>
          </div>
          <div style={{"display": "flex", "flexWrap": "wrap", "alignItems": "flex-start", "justifyContent": "space-between", "gap": "var(--space-12)"}}>
            <div style={{"flex": "999 1 560px", "minWidth": "0", "display": "flex", "flexDirection": "column", "gap": "var(--space-12)"}}>
              {(v.sections || []).map((sec: any, sec__i: number) => (
                <Fragment key={sec__i}>
                  <section style={{"display": "flex", "flexDirection": "column", "borderTop": "1px solid var(--line-strong)"}}>
                    <h2 style={{"margin": "0", "padding": "var(--space-4) 0 var(--space-2)", "fontSize": "28px", "lineHeight": "32px", "fontWeight": "400", "letterSpacing": "-0.02em"}}>
                      {sec?.title}
                    </h2>
                    {(sec?.tasks || []).map((task: any, task__i: number) => (
                      <Fragment key={task__i}>
                        <div className="task">
                          <span className="task-name">
                            {task?.name}
                          </span>
                          <div style={{"display": "flex", "flexWrap": "wrap", "gap": "var(--space-2)"}}>
                            {(task?.links || []).map((l: any, l__i: number) => (
                              <Fragment key={l__i}>
                                <button type="button" className="link" data-empty={l?.empty} aria-pressed={l?.pressed} title={l?.title} onClick={l?.pick}>
                                  <span>
                                    {l?.name}
                                  </span>
                                  {l?.isWeb ? (
                                    <>
                                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                        <path d="M6 18L18 6M8 6h10v10" />
                                      </svg>
                                    </>
                                  ) : null}
                                  {l?.isApp ? (
                                    <>
                                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                        <rect x="3.5" y="5" width="17" height="12" rx="1.5" />
                                        <path d="M9 20.5h6" />
                                      </svg>
                                    </>
                                  ) : null}
                                </button>
                              </Fragment>
                            ))}
                            {v.editing ? (
                              <>
                                <button type="button" className="link link-add" aria-label={task?.addLabel} onClick={task?.add}>
                                  +
                                </button>
                              </>
                            ) : null}
                          </div>
                        </div>
                      </Fragment>
                    ))}
                    {v.editing ? (
                      <>
                        <div className="task">
                          <span className="task-name" style={{"color": "var(--ink-muted)"}}>
                            Nieuwe taak
                          </span>
                          <div>
                            <button type="button" className="link link-add" aria-label={sec?.addLabel} onClick={sec?.add}>
                              +
                            </button>
                          </div>
                        </div>
                      </>
                    ) : null}
                  </section>
                </Fragment>
              ))}
              {v.hasNotice ? (
                <>
                  <span className="caption" role="status" style={{"color": "var(--ink-muted)"}}>
                    {v.notice}
                  </span>
                </>
              ) : null}
            </div>
            {v.editing ? (
              <>
                <aside aria-label="Knop" style={{"flex": "1 1 280px", "maxWidth": "320px", "display": "flex", "flexDirection": "column", "gap": "var(--space-4)"}}>
                  {v.showDetail ? (
                    <>
                      <div style={{"display": "flex", "flexDirection": "column", "gap": "var(--space-4)"}}>
                        <div style={{"display": "flex", "flexDirection": "column", "gap": "2px"}}>
                          <span className="label">
                            {v.sel?.name}
                          </span>
                          <span className="caption" style={{"color": "var(--ink-muted)"}}>
                            {v.sel?.where}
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
                      </div>
                    </>
                  ) : null}
                  {v.showHint ? (
                    <>
                      <p className="caption" style={{"margin": "0", "color": "var(--ink-muted)"}}>
                        Kies een knop om hem te bewerken, of voeg met + een knop of taak toe.
                      </p>
                    </>
                  ) : null}
                  {v.showForm ? (
                    <>
                      <form style={{"display": "flex", "flexDirection": "column", "gap": "var(--space-4)"}} onSubmit={v.submit}>
                        <span className="label">
                          {v.formTitle}
                        </span>
                        <div className="at-field">
                          <span className="at-field-label">
                            Fase
                          </span>
                          <div role="group" aria-label="Fase" style={{"display": "flex", "flexWrap": "wrap", "gap": "2px"}}>
                            {(v.phases || []).map((p: any, p__i: number) => (
                              <Fragment key={p__i}>
                                <button type="button" className="seg" aria-pressed={p?.pressed} onClick={p?.pick}>
                                  {p?.label}
                                </button>
                              </Fragment>
                            ))}
                          </div>
                        </div>
                        <div className="at-field">
                          <label className="at-field-label" htmlFor="t-task">
                            Taak
                          </label>
                          <At.Input id="t-task" placeholder="Bijvoorbeeld Zonnestudie" value={v.fTask} onChange={v.typeTask} />
                        </div>
                        <div className="at-field">
                          <label className="at-field-label" htmlFor="t-name">
                            Naam op de knop
                          </label>
                          <At.Input id="t-name" placeholder="Bijvoorbeeld Rhino" value={v.fName} onChange={v.typeName} />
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
              </>
            ) : null}
          </div>
        </div>
      </main>
    </div>
  );
}
