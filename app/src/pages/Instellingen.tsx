// The "Instellingen — versie en gekoppelde mappen" screen. Markup from Instellingen.dc.html in the Atelier app template, one to one.
import { Fragment } from 'react';
import * as At from '../components/atelier';
import { useDC } from '../dc/runtime';
import logo from '../brand/logo.svg';
import Logic from './Instellingen.logic.js';
import './Instellingen.css';

export function InstellingenPage() {
  const v: any = useDC(Logic);
  return (
    <div className="p-instellingen" style={{"minHeight": "100vh", "display": "flex", "flexWrap": "wrap", "background": "var(--surface-000)", "color": "var(--ink)", "fontFamily": "var(--font-sans)"}}>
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
          <a href="#/instellingen" className="at-nav-item" aria-current="page" style={{"justifyContent": "flex-start", "gap": "var(--space-2)", "background": "#f3f2ee", "fontWeight": "500"}}>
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
              Asset Manager
            </span>
            <h1 className="at-header-title">
              Instellingen
            </h1>
          </div>
        </header>
        <div className="g-body">
          <div style={{"maxWidth": "920px", "display": "flex", "flexDirection": "column", "gap": "var(--space-12)"}}>
            <div style={{"display": "flex", "flexWrap": "wrap", "gap": "var(--space-12)", "alignItems": "stretch"}}>
              <section style={{"flex": "1 1 400px", "minWidth": "0", "display": "flex", "flexDirection": "column", "gap": "var(--space-4)"}}>
                <At.SectionLabel>
                  Versie
                </At.SectionLabel>
                <div style={{"flex": "1 1 auto", "display": "flex", "flexWrap": "wrap", "gap": "var(--space-8)"}}>
                  <div style={{"flex": "1 1 340px", "minWidth": "0", "display": "flex", "flexDirection": "column", "gap": "var(--space-4)", "boxSizing": "border-box", "padding": "var(--grid-inset)", "borderRadius": "var(--radius-md)", "background": "#f3f2ee"}}>
                    {v.showAvailable ? (
                      <>
                        <div style={{"display": "flex", "flexDirection": "column", "gap": "var(--space-3)"}}>
                          <span className="micro" style={{"color": "var(--ink-muted)", "textTransform": "uppercase"}}>
                            Update beschikbaar
                          </span>
                          <h2 className="heading" style={{"margin": "0"}}>
                            Versie {v.newVersion}
                          </h2>
                          <div style={{"display": "flex", "flexWrap": "wrap", "gap": "var(--space-2)"}}>
                            <At.Button variant="primary" icon="download" iconRight={v.none} onClick={v.startUpdate}>
                              Bijwerken naar {v.newVersion}
                            </At.Button>
                          </div>
                        </div>
                      </>
                    ) : null}
                    {v.showUpdating ? (
                      <>
                        <div style={{"display": "flex", "flexDirection": "column", "gap": "var(--space-3)"}}>
                          <span className="micro" style={{"color": "var(--ink-muted)", "textTransform": "uppercase"}}>
                            Bezig
                          </span>
                          <h2 className="heading" style={{"margin": "0"}}>
                            Bijwerken naar {v.newVersion}
                          </h2>
                          <div style={{"height": "4px", "borderRadius": "var(--radius-full)", "background": "var(--line)", "overflow": "hidden"}}>
                            <div style={{"width": v.progress, "height": "100%", "background": "var(--ink)", "transition": "width 400ms"}} />
                          </div>
                          <p className="caption" style={{"margin": "0", "color": "var(--ink-muted)"}}>
                            {v.updateStep}
                          </p>
                        </div>
                      </>
                    ) : null}
                    {v.showDone ? (
                      <>
                        <div style={{"display": "flex", "flexDirection": "column", "gap": "var(--space-3)"}}>
                          <span className="micro" style={{"color": "var(--ink-muted)", "textTransform": "uppercase"}}>
                            {v.doneEyebrow}
                          </span>
                          <h2 className="heading" style={{"margin": "0"}}>
                            {v.doneTitle}
                          </h2>
                          <p className="body-sm" style={{"margin": "0", "color": "var(--ink-muted)"}}>
                            Versie {v.installed} is geïnstalleerd. {v.checkedLabel}.
                          </p>
                          <div>
                            <At.Button icon="refresh" iconRight={v.none} onClick={v.recheck}>
                              Opnieuw controleren
                            </At.Button>
                          </div>
                        </div>
                      </>
                    ) : null}
                    {v.hasCheckError ? (
                      <p className="caption" style={{"margin": "0", "color": "var(--ink-muted)"}}>
                        {v.checkError}
                      </p>
                    ) : null}
                  </div>
                </div>
                <At.Toggle label="Automatisch controleren op updates" defaultChecked={v.yes} />
              </section>
              <section style={{"flex": "1 1 400px", "minWidth": "0", "display": "flex", "flexDirection": "column", "gap": "var(--space-4)"}}>
                <At.SectionLabel>
                  Database
                </At.SectionLabel>
                <At.SpecTable rows={v.dbRows} />
                <div style={{"display": "flex", "flexWrap": "wrap", "gap": "var(--space-2)"}}>
                  <At.Button className="db-btn" icon="download" iconRight={v.none} onClick={v.backup}>
                    Back-up maken
                  </At.Button>
                  <At.Button variant="ghost" icon="refresh" iconRight={v.none} onClick={v.rescanAll}>
                    Alles opnieuw scannen
                  </At.Button>
                </div>
              </section>
            </div>
            <section style={{"display": "flex", "flexDirection": "column", "gap": "var(--space-4)"}}>
              <At.SectionLabel aside={v.linkSummary}>
                Gekoppelde mappen
              </At.SectionLabel>
              <div style={{"display": "flex", "flexDirection": "column", "gap": "var(--space-2)"}}>
                <div style={{"display": "flex", "flexWrap": "wrap", "gap": "var(--space-2)", "alignItems": "center"}}>
                  <At.Button variant="primary" icon="plus" iconRight={v.none} onClick={v.addLink}>
                    Toevoegen
                  </At.Button>
                  <div className="path-field" style={{"flex": "1 1 320px", "minWidth": "0"}}>
                    <At.Input id="f-path" icon="folder" aria-label="Pad naar de map" placeholder={"D:\\Projecten"} value={v.newPath} onChange={v.typePath} onKeyDown={v.addLink} />
                  </div>
                </div>
                {v.pathError ? (
                  <>
                    <span className="at-field-error">
                      Vul eerst het pad naar een map in.
                    </span>
                  </>
                ) : null}
              </div>
              <div style={{"display": "flex", "flexWrap": "wrap", "gap": "var(--space-6)", "alignItems": "stretch"}}>
                <nav aria-label="Gekoppelde mappen" style={{"flex": "1 1 320px", "maxWidth": "720px", "display": "flex", "flexDirection": "column", "gap": "2px"}}>
                  {(v.rows || []).map((row: any, row__i: number) => (
                    <Fragment key={row__i}>
                      <div className="tree-line" style={{"display": "flex", "alignItems": "center", "gap": "var(--space-2)"}}>
                        <button type="button" className="tree-row" style={{"flex": "1 1 auto", "minWidth": "0"}} aria-current={row?.current} aria-expanded={row?.expanded} title={row?.title} onClick={row?.pick} onContextMenu={row?.menu}>
                          {(row?.guides || []).map((g: any, g__i: number) => (
                            <Fragment key={g__i}>
                              <span aria-hidden="true" style={{"flex": "none", "width": "22px"}} />
                            </Fragment>
                          ))}
                          <span style={{"flex": "none", "display": "inline-flex", "width": "16px", "color": "var(--ink-muted)"}}>
                            {row?.hasKids ? (
                              <>
                                <At.Icon name={row?.chevron} size="16" />
                              </>
                            ) : null}
                          </span>
                          <span style={{"flex": "none", "display": "inline-flex", "color": "var(--ink-muted)"}}>
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" aria-hidden="true">
                              <path d="M1.75 4.25c0-.55.45-1 1-1h3.4l1.5 1.5h5.6c.55 0 1 .45 1 1v6.5c0 .55-.45 1-1 1H2.75c-.55 0-1-.45-1-1v-8z" />
                            </svg>
                          </span>
                          <span style={{"flex": "1", "minWidth": "0", "overflow": "hidden", "textOverflow": "ellipsis", "whiteSpace": "nowrap"}}>
                            {row?.label}
                          </span>
                        </button>
                        <div style={{"flex": "none", "width": "150px"}}>
                          <At.Select className={row?.catClass} aria-label={row?.catAria} options={row?.cats} value={row?.cat} onChange={row?.setCat} />
                        </div>
                        {row?.unlinkAsk ? (
                          <button type="button" className="tree-unlink" aria-label={row?.unlinkAria} title={row?.unlinkAria} onClick={row?.askUnlink}>
                            <At.Icon name="close" size="16" />
                          </button>
                        ) : row?.unlinkConfirm ? null : (
                          <span aria-hidden="true" style={{"flex": "none", "width": "32px"}} />
                        )}
                        {row?.unlinkConfirm ? (
                          <span role="group" aria-label={row?.unlinkAria} style={{"display": "inline-flex", "alignItems": "center", "gap": "var(--space-2)"}}>
                            <At.Button size="sm" variant="primary" onClick={row?.unlink}>Ontkoppelen</At.Button>
                            <At.Button size="sm" variant="ghost" onClick={row?.cancelUnlink}>Annuleren</At.Button>
                          </span>
                        ) : null}
                      </div>
                    </Fragment>
                  ))}
                </nav>
                <div hidden style={{"display": "none"}}>
                  <div style={{"display": "flex", "flexWrap": "wrap", "alignItems": "flex-start", "justifyContent": "space-between", "gap": "var(--space-4)"}}>
                    <div style={{"display": "flex", "flexDirection": "column", "gap": "var(--space-1)"}}>
                      <h3 className="title" style={{"margin": "0"}}>
                        {v.selLabel}
                      </h3>
                      <span className="body-sm" style={{"color": "var(--ink-muted)"}}>
                        {v.selMeta}
                      </span>
                    </div>
                    {v.selIsRoot ? (
                      <>
                        <span style={{"display": "inline-flex", "gap": "var(--space-2)"}}>
                          <At.Button size="sm" icon="refresh" iconRight={v.none} onClick={v.rescanSel}>
                            Opnieuw scannen
                          </At.Button>
                          <At.Button size="sm" variant="ghost" icon="close" iconRight={v.none} onClick={v.unlinkSel}>
                            Ontkoppelen
                          </At.Button>
                        </span>
                      </>
                    ) : null}
                  </div>
                  {v.hasTiles ? (
                    <>
                      <div style={{"display": "flex", "flexDirection": "column", "gap": "var(--space-3)"}}>
                        <span className="label">
                          Submappen
                        </span>
                        <div style={{"display": "grid", "gridTemplateColumns": "repeat(auto-fill, minmax(150px, 1fr))", "gap": "var(--space-3)"}}>
                          {(v.tiles || []).map((t: any, t__i: number) => (
                            <Fragment key={t__i}>
                              <button type="button" className="folder-tile" onClick={t?.pick} aria-label={t?.aria}>
                                <svg viewBox="0 0 120 84" width="100%" aria-hidden="true" style={{"display": "block"}}>
                                  <path d="M6 12a6 6 0 0 1 6-6h28l8 8h60a6 6 0 0 1 6 6v54a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6z" fill="var(--line-strong)" />
                                  <rect x="20" y="14" width="56" height="44" rx="3" fill="var(--surface-000)" stroke="var(--line)" />
                                  <rect x="40" y="10" width="56" height="44" rx="3" fill="var(--surface-000)" stroke="var(--line)" />
                                  <path d="M6 32a6 6 0 0 1 6-6h96a6 6 0 0 1 6 6v42a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6z" fill="var(--ink)" />
                                </svg>
                                <span className="label" style={{"display": "block", "marginTop": "var(--space-2)"}}>
                                  {t?.label}
                                </span>
                                <span className="caption numeric" style={{"display": "block", "color": "var(--ink-muted)"}}>
                                  {t?.count}
                                </span>
                              </button>
                            </Fragment>
                          ))}
                        </div>
                      </div>
                    </>
                  ) : null}
                  {v.noTiles ? (
                    <>
                      <p className="body-sm" style={{"margin": "0", "padding": "var(--space-6)", "borderRadius": "var(--radius-md)", "boxShadow": "inset 0 0 0 1px var(--line)", "color": "var(--ink-muted)"}}>
                        {v.leafNote}
                      </p>
                    </>
                  ) : null}
                </div>
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
