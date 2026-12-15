// The reader: PDF and EPUB with marks. Markup from Reader.dc.html in the Atelier app template; a PDF from disk is
// drawn on a canvas with its sentences as click areas.
import { Fragment } from 'react';
import * as At from '../components/atelier';
import { useDC } from '../dc/runtime';
import logo from '../brand/logo.svg';
import Logic from './Reader.logic.js';
import './Reader.css';

export function ReaderPage() {
  const v: any = useDC(Logic);
  return (
    <div className="p-reader" style={{"height": "100vh", "minHeight": "640px", "display": "flex", "flexWrap": "nowrap", "background": "var(--surface-000)", "color": "var(--ink)", "fontFamily": "var(--font-sans)"}}>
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
          <At.Input icon="search" className="search-input" placeholder="Zoeken" value={v.searchQ} onChange={v.typeSearch} onKeyDown={v.searchKey} aria-label="Zoeken" style={{"width": "100%"}} />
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
        <div style={{"boxSizing": "border-box", "height": "calc(var(--grid-head) - var(--grid-frame))", "padding": "var(--space-4) var(--grid-gutter) var(--space-2)", "display": "flex", "flexDirection": "column", "justifyContent": "flex-end", "gap": "var(--space-1)"}}>
          <div style={{"display": "flex", "flexWrap": "wrap", "alignItems": "center", "justifyContent": "space-between", "gap": "var(--space-3)"}}>
            <div style={{"display": "flex", "alignItems": "baseline", "gap": "2px", "minWidth": "0"}}>
              <h1 className="title" style={{"margin": "0", "padding": "2px 0"}}>
                {v.docTitle}
              </h1>
              <span className="body-sm" style={{"flex": "none", "color": "var(--ink-muted)"}}>
                {v.ext}
              </span>
            </div>
            <div style={{"display": "flex", "alignItems": "center", "gap": "var(--space-3)"}}>
              <span className="caption" style={{"color": "var(--ink-muted)"}}>
                {v.saveState}
              </span>
              <At.Button variant="primary" iconRight={v.none} onClick={v.save}>
                Opslaan
              </At.Button>
            </div>
          </div>
          <nav aria-label="Menu" style={{"position": "relative", "display": "flex", "flexWrap": "wrap", "gap": "2px", "marginLeft": "-8px"}}>
            <div style={{"position": "relative"}}>
              <button type="button" className="menu" aria-expanded={v.fileOpen} onClick={v.toggleFile}>
                Bestand
              </button>
              {v.showFile ? (
                <>
                  <div className="dd" role="menu">
                    <span className="micro" style={{"display": "block", "padding": "6px var(--space-3) 2px", "color": "var(--ink-muted)", "textTransform": "uppercase"}}>
                      Openen
                    </span>
                    <button type="button" className="dd-item" role="menuitem" onClick={v.openOther}>
                      <span>
                        Ander bestand…
                      </span>
                      <span className="micro" style={{"color": "var(--ink-muted)"}}>
                        PDF, EPUB
                      </span>
                    </button>
                    {(v.docs || []).map((d: any, d__i: number) => (
                      <Fragment key={d__i}>
                        <button type="button" className="dd-item" role="menuitem" aria-current={d?.current} onClick={d?.pick}>
                          <span>
                            {d?.title}
                          </span>
                          <span className="micro" style={{"color": "var(--ink-muted)"}}>
                            {d?.kind}
                          </span>
                        </button>
                      </Fragment>
                    ))}
                  </div>
                </>
              ) : null}
            </div>
            <button type="button" className="menu">
              Beeld
            </button>
            <div style={{"position": "relative"}}>
              <button type="button" className="menu" aria-expanded={v.marksOpen} onClick={v.toggleMarks}>
                Markeringen{' '}
                <span className="micro" style={{"color": "var(--ink-muted)"}}>
                  {v.markCount}
                </span>
              </button>
              {v.showMarks ? (
                <>
                  <div className="dd dd-wide" role="menu">
                    {(v.marks || []).map((m: any, m__i: number) => (
                      <Fragment key={m__i}>
                        <div className="mark">
                          <button type="button" className="mark-go" role="menuitem" onClick={m?.go}>
                            <span className="body-sm" style={{"display": "block", "paddingLeft": "var(--space-2)", "borderLeft": "1.5px solid var(--ink)"}}>
                              {m?.text}
                            </span>
                            <span className="micro" style={{"display": "block", "marginTop": "var(--space-1)", "paddingLeft": "var(--space-2)", "color": "var(--ink-muted)"}}>
                              {m?.where}
                            </span>
                          </button>
                          <At.IconButton icon="close" size="sm" label={m?.removeLabel} onClick={m?.remove} />
                        </div>
                      </Fragment>
                    ))}
                    {v.noMarks ? (
                      <>
                        <p className="body-sm" style={{"margin": "0", "padding": "var(--space-3)", "color": "var(--ink-muted)"}}>
                          Nog geen markeringen in dit document. Zet Markeren aan en klik op een zin.
                        </p>
                      </>
                    ) : null}
                  </div>
                </>
              ) : null}
            </div>
          </nav>
        </div>
        <div role="toolbar" aria-label="Lezen" style={{"boxSizing": "border-box", "minHeight": "var(--grid-bar)", "display": "flex", "flexWrap": "wrap", "alignItems": "center", "gap": "2px", "marginLeft": "var(--grid-gutter)", "padding": "var(--space-2) var(--space-4)", "background": "#f3f2ee"}}>
          <button type="button" className="tb tb-text" aria-pressed={v.toolPen} onClick={v.pickPen}>
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
              <path d="M13.5 3.5l3 3L7 16l-4 1 1-4 9.5-9.5z" />
            </svg>
            <span>
              Pen
            </span>
          </button>
          <div style={{"position": "relative", "display": "flex", "alignItems": "center", "marginRight": "var(--space-1)"}}>
            <button type="button" className="tb tb-text" aria-pressed={v.toolMark} onClick={v.pickMark}>
              <span className="tool-swatch" data-color={v.markColor} aria-hidden="true" />
              <span>
                Markeren
              </span>
            </button>
            <button type="button" className="tb" style={{"width": "24px", "minWidth": "24px"}} aria-haspopup="true" aria-expanded={v.colorOpen} aria-label="Markeerkleur kiezen" title="Markeerkleur kiezen" onClick={v.toggleColor}>
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
                <path d="M3 4.5l3 3 3-3" />
              </svg>
            </button>
            {v.showColor ? (
              <>
                <div className="dd dd-color" role="menu" style={{"minWidth": "160px"}}>
                  {(v.colors || []).map((c: any, c__i: number) => (
                    <Fragment key={c__i}>
                      <button type="button" className="dd-item" role="menuitemradio" aria-checked={c?.current} aria-current={c?.current} onClick={c?.pick}>
                        <span style={{"display": "flex", "alignItems": "center", "gap": "6px"}}>
                          <span className="tool-swatch" data-color={c?.id} />
                          {c?.label}
                        </span>
                      </button>
                    </Fragment>
                  ))}
                </div>
              </>
            ) : null}
          </div>
          <button type="button" className="tb tb-text" aria-pressed={v.toolLine} onClick={v.pickLine}>
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
              <path d="M6 4v6a4 4 0 008 0V4" />
              <path d="M4 17h12" />
            </svg>
            <span>
              Onderstrepen
            </span>
          </button>
          <button type="button" className="tb tb-text" aria-pressed={v.toolErase} onClick={v.pickErase}>
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
              <path d="M8 16l-4-4 8-8 6 6-6 6H8z" />
              <path d="M7 9l6 6" />
            </svg>
            <span>
              Gum
            </span>
          </button>
          <div className="tb-search-wrap">
            <label className="tb-search">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true">
                <circle cx="7" cy="7" r="4.5" />
                <path d="M10.5 10.5L14 14" />
              </svg>
              <input type="search" aria-label="Zoeken in document" placeholder="Zoeken" value={v.q} onChange={v.setQ} onKeyDown={v.qKey} onBlur={v.qBlur} autoComplete="off" />
              <span className="micro">
                {v.hitLabel}
              </span>
            </label>
            {v.showSug ? (
              <>
                <div className="tb-suggest" role="listbox" aria-label="Suggesties">
                  {(v.sugs || []).map((g: any, g__i: number) => (
                    <Fragment key={g__i}>
                      <button type="button" className="sug" role="option" aria-selected={g?.current} onMouseDown={g?.pick}>
                        <span>
                          <span>
                            {g?.pre}
                          </span>
                          <span className="sug-rest">
                            {g?.rest}
                          </span>
                        </span>
                        <span className="sug-meta">
                          {g?.meta}
                        </span>
                      </button>
                    </Fragment>
                  ))}
                </div>
              </>
            ) : null}
          </div>
        </div>
        <div style={{"position": "relative", "flex": "1 1 auto", "display": "flex", "minHeight": "0", "paddingLeft": "var(--grid-gutter)"}}>
          <section aria-label="Pagina" className={v.readerClass} style={{"flex": "1 1 auto", "display": "flex", "justifyContent": "center", "alignItems": "flex-start", "padding": "var(--space-8) var(--space-6) var(--space-12)", "background": "#f3f2ee", "overflow": "auto"}}>
            <article style={{"position": "relative", "boxSizing": "border-box", "width": v.aw, "maxWidth": "100%", "minHeight": v.pdfFile ? v.pdfH : v.amh, "padding": v.pad, "background": "var(--surface-000)", "boxShadow": "var(--shadow-overlay)", "fontFamily": v.fontStack, "fontSize": v.afs, "lineHeight": "1.6", "color": "var(--ink)"}}>
              {v.pdfFile ? (
                <div style={{"position": "relative", "height": v.pdfH}}>
                  <canvas ref={v.canvasRef} style={{"display": "block"}} />
                  <svg className="pdf-boxes" aria-label="Zinnen op deze pagina">
                    {(v.boxes || []).map((b: any, b__i: number) => (
                      <g key={b__i} className="sent-box" data-mark={b.mark} data-color={b.color} data-hit={b.hit} onClick={b.toggle}>
                        <title>{b.label}</title>
                        {b.rects.map((r: any, r__i: number) => (
                          <Fragment key={r__i}>
                            <rect x={r.x} y={r.y} width={r.w} height={r.h} />
                            <line x1={r.x} x2={r.x + r.w} y1={r.y + r.h} y2={r.y + r.h} />
                          </Fragment>
                        ))}
                      </g>
                    ))}
                  </svg>
                </div>
              ) : (
                <>
              {v.isPdf ? (
                  <>
                    <div className="micro" style={{"display": "flex", "justifyContent": "space-between", "paddingBottom": "var(--space-3)", "marginBottom": "var(--space-4)", "borderBottom": "1px solid var(--line)", "color": "var(--ink-muted)"}}>
                      <span>
                        {v.docTitle}
                      </span>
                      <span>
                        {v.pdfFolio}
                      </span>
                    </div>
                  </>
                ) : null}
                <h2 style={{"margin": "0 0 0.8em", "fontFamily": "var(--font-display)", "fontWeight": "500", "fontSize": "1.35em", "lineHeight": "1.2", "letterSpacing": "-0.01em"}}>
                  {v.pageTitle}
                </h2>
                {(v.paras || []).map((para: any, para__i: number) => (
                  <Fragment key={para__i}>
                    <p style={{"margin": "0 0 1em"}}>
                      {(para?.sents || []).map((s: any, s__i: number) => (
                        <Fragment key={s__i}>
                          <button type="button" className="sent" data-hit={s?.hit} data-mark={s?.mark} data-color={s?.color} aria-pressed={s?.marked} onClick={s?.toggle}>
                            {s?.text}
                          </button>
                        </Fragment>
                      ))}
                    </p>
                  </Fragment>
                ))}
                </>
              )}
              <svg className="ink" aria-hidden="true" onPointerDown={v.penDown} onPointerMove={v.penMove} onPointerUp={v.penUp} onPointerLeave={v.penUp}>
                <path className="ink-path" d={v.inkD} onClick={v.inkErase} />
              </svg>
            </article>
          </section>
          <nav aria-label="Paginanavigatie" style={{"position": "absolute", "right": "var(--space-6)", "bottom": "var(--space-6)", "display": "flex", "flexDirection": "column", "alignItems": "flex-end"}}>
            <div style={{"display": "flex", "flexDirection": "column", "gap": "var(--space-2)", "maxHeight": "420px", "padding": "4px", "marginRight": "-4px", "overflowY": "auto"}}>
              {(v.thumbs || []).map((t: any, t__i: number) => (
                <Fragment key={t__i}>
                  <button type="button" className="thumb" aria-current={t?.current} aria-label={t?.label} title={t?.label} onClick={t?.go}>
                    <span className="thumb-line" style={{"width": "80%", "height": "4px"}} />
                    <span className="thumb-line" style={{"width": "55%", "height": "4px", "marginBottom": "3px"}} />
                    <span className="thumb-line" style={{"width": "90%"}} />
                    <span className="thumb-line" style={{"width": "75%"}} />
                    <span className="thumb-line" style={{"width": "85%"}} />
                    <span className="thumb-line" style={{"width": "60%"}} />
                    <span className="thumb-num" aria-hidden="true">
                      {t?.n}
                    </span>
                  </button>
                </Fragment>
              ))}
            </div>
          </nav>
        </div>
      </main>
    </div>
  );
}
