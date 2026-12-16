// The "Kleuren — kleuren van het scherm bewaren" screen. Markup from Kleuren.dc.html in the Atelier app template, one to one.
import { Fragment } from 'react';
import * as At from '../components/atelier';
import { useDC } from '../dc/runtime';
import logo from '../brand/logo.svg';
import Logic from './Kleuren.logic.js';
import './Kleuren.css';

export function KleurenPage() {
  const v: any = useDC(Logic);
  return (
    <div className="p-kleuren" style={{"minHeight": "100vh", "display": "flex", "flexWrap": "wrap", "background": "var(--surface-000)", "color": "var(--ink)", "fontFamily": "var(--font-sans)"}}>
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
              Kleuren
            </h1>
          </div>
          <div style={{"display": "flex", "alignItems": "center", "gap": "var(--space-4)"}}>
            <span className="caption" style={{"color": "var(--ink-muted)"}}>
              Ctrl Alt C kiest overal op het scherm
            </span>
            <At.Button variant="primary" size="sm" onClick={v.pick}>
              Kleur kiezen
            </At.Button>
          </div>
        </header>
        <div className="g-body">
          <div style={{"display": "flex", "flexWrap": "wrap", "alignItems": "center", "justifyContent": "space-between", "gap": "var(--space-4)", "paddingBottom": "var(--space-4)", "borderBottom": "1px solid var(--line)"}}>
            <div role="group" aria-label="Weergave" style={{"display": "flex", "flexWrap": "wrap", "gap": "2px"}}>
              {(v.views || []).map((w: any, w__i: number) => (
                <Fragment key={w__i}>
                  <button type="button" className="seg" aria-pressed={w?.pressed} onClick={w?.pick}>
                    {w?.label}
                  </button>
                </Fragment>
              ))}
            </div>
            <div className="dial" role="group" aria-label="Detail">
              <button type="button" aria-label="Minder detail" disabled={v.dialMinOff} onClick={v.dialDown}>
                −
              </button>
              <span>
                {v.dialLabel}
              </span>
              <button type="button" aria-label="Meer detail" disabled={v.dialMaxOff} onClick={v.dialUp}>
                +
              </button>
            </div>
          </div>
          <div style={{"display": "flex", "flexWrap": "wrap", "alignItems": "flex-start", "gap": "var(--space-12)", "paddingTop": "var(--space-6)"}}>
            <section aria-label={v.viewLabel} style={{"flex": "999 1 560px", "minWidth": "0", "display": "flex", "flexDirection": "column", "gap": "var(--space-8)"}}>
              {v.hasNotice ? (
                <>
                  <span className="caption" role="status" style={{"color": "var(--ink-muted)"}}>
                    {v.notice}
                  </span>
                </>
              ) : null}
              {v.isDays ? (
                <>
                  <div style={{"display": "flex", "flexDirection": "column", "gap": "var(--space-12)"}}>
                    {(v.days || []).map((d: any, d__i: number) => (
                      <Fragment key={d__i}>
                        <div style={{"display": "flex", "flexDirection": "column", "gap": "var(--space-4)"}}>
                          <div style={{"display": "flex", "alignItems": "baseline", "justifyContent": "space-between", "gap": "var(--space-4)"}}>
                            <h2 className="label" style={{"margin": "0"}}>
                              {d?.label}
                            </h2>
                            <span className="caption" style={{"color": "var(--ink-muted)"}}>
                              {d?.count}
                            </span>
                          </div>
                          {v.showDay ? (
                            <>
                              <p className="caption" style={{"margin": "0", "color": "var(--ink-muted)", "maxWidth": "72ch"}}>
                                {d?.summary}
                              </p>
                            </>
                          ) : null}
                          <div style={{"display": "grid", "gridTemplateColumns": v.cols, "gap": "var(--space-4)"}}>
                            {(d?.colors || []).map((c: any, c__i: number) => (
                              <Fragment key={c__i}>
                                <button type="button" className="cell" aria-pressed={c?.pressed} aria-label={c?.label} onClick={c?.pick}>
                                  <span className="chip" style={{"background": c?.hex}} />
                                  {v.showNames ? (
                                    <>
                                      <span className="nm">
                                        {c?.name}
                                      </span>
                                    </>
                                  ) : null}
                                  {v.showSource ? (
                                    <>
                                      <span className="src">
                                        {c?.where}
                                      </span>
                                    </>
                                  ) : null}
                                </button>
                              </Fragment>
                            ))}
                          </div>
                        </div>
                      </Fragment>
                    ))}
                  </div>
                </>
              ) : null}
              {v.isGrid ? (
                <>
                  <div style={{"display": "flex", "flexDirection": "column", "gap": "var(--space-6)"}}>
                    {v.isSpectrum ? (
                      <>
                        <div className="strip" role="group" aria-label="Spectrum">
                          {(v.flat || []).map((s: any, s__i: number) => (
                            <Fragment key={s__i}>
                              <button type="button" aria-label={s?.label} aria-pressed={s?.pressed} style={{"background": s?.hex}} onClick={s?.pick} />
                            </Fragment>
                          ))}
                        </div>
                      </>
                    ) : null}
                    {v.gridEmpty ? (
                      <>
                        <p className="caption" style={{"margin": "0", "color": "var(--ink-muted)", "maxWidth": "56ch"}}>
                          {v.emptyText}
                        </p>
                      </>
                    ) : null}
                    <div style={{"display": "grid", "gridTemplateColumns": v.cols, "gap": "var(--space-4)"}}>
                      {(v.flat || []).map((c: any, c__i: number) => (
                        <Fragment key={c__i}>
                          <button type="button" className="cell" aria-pressed={c?.pressed} aria-label={c?.label} onClick={c?.pick}>
                            <span className="chip" style={{"background": c?.hex}} />
                            {v.showNames ? (
                              <>
                                <span className="nm">
                                  {c?.name}
                                </span>
                              </>
                            ) : null}
                            {v.showSource ? (
                              <>
                                <span className="src">
                                  {c?.where}
                                </span>
                              </>
                            ) : null}
                          </button>
                        </Fragment>
                      ))}
                    </div>
                  </div>
                </>
              ) : null}
              {v.isSimilar ? (
                <>
                  <div style={{"display": "flex", "flexDirection": "column", "gap": "var(--space-4)"}}>
                    <p className="caption" style={{"margin": "0", "color": "var(--ink-muted)", "maxWidth": "64ch"}}>
                      Bewaarde kleuren die het dichtst bij {v.selName} liggen, gemeten in OKLab. Een afstand onder 5 is met het oog nauwelijks te onderscheiden.
                    </p>
                    <div style={{"display": "grid", "gridTemplateColumns": "40px minmax(0, 1fr) 140px 64px", "gap": "var(--space-4)", "paddingBottom": "var(--space-2)", "borderBottom": "1px solid var(--line-strong)"}}>
                      <span />
                      <span className="micro" style={{"color": "var(--ink-muted)"}}>
                        KLEUR EN VINDPLAATS
                      </span>
                      <span className="micro" style={{"color": "var(--ink-muted)"}}>
                        BEWAARD
                      </span>
                      <span className="micro" style={{"color": "var(--ink-muted)", "textAlign": "right"}}>
                        AFSTAND
                      </span>
                    </div>
                    <div>
                      {(v.similar || []).map((r: any, r__i: number) => (
                        <Fragment key={r__i}>
                          <button type="button" className="row" onClick={r?.pick}>
                            <span className="chip" style={{"background": r?.hex}} />
                            <span style={{"display": "flex", "flexDirection": "column", "minWidth": "0"}}>
                              <span style={{"font": "500 13px/18px var(--font-sans)"}}>
                                {r?.name}
                              </span>
                              <span className="caption" style={{"color": "var(--ink-muted)", "overflow": "hidden", "textOverflow": "ellipsis", "whiteSpace": "nowrap"}}>
                                {r?.where}
                              </span>
                            </span>
                            <span className="caption" style={{"color": "var(--ink-muted)"}}>
                              {r?.when}
                            </span>
                            <span className="numeric" style={{"fontSize": "13px", "textAlign": "right"}}>
                              {r?.dist}
                            </span>
                          </button>
                        </Fragment>
                      ))}
                    </div>
                  </div>
                </>
              ) : null}
              {v.isTable ? (
                <>
                  <div style={{"display": "flex", "flexDirection": "column", "gap": "var(--space-6)"}}>
                    <div style={{"display": "flex", "flexWrap": "wrap", "alignItems": "center", "justifyContent": "space-between", "gap": "var(--space-4)"}}>
                      <div role="group" aria-label="Palet" style={{"display": "flex", "flexWrap": "wrap", "gap": "2px"}}>
                        {(v.palettes || []).map((p: any, p__i: number) => (
                          <Fragment key={p__i}>
                            <button type="button" className="seg" aria-pressed={p?.pressed} onClick={p?.pick}>
                              {p?.name}
                            </button>
                          </Fragment>
                        ))}
                        <button type="button" className="seg" onClick={v.newPalette}>
                          Nieuw palet
                        </button>
                      </div>
                      <div role="group" aria-label="Achtergrond" style={{"display": "flex", "flexWrap": "wrap", "gap": "2px"}}>
                        {(v.grounds || []).map((g: any, g__i: number) => (
                          <Fragment key={g__i}>
                            <button type="button" className="seg" aria-pressed={g?.pressed} onClick={g?.pick}>
                              {g?.label}
                            </button>
                          </Fragment>
                        ))}
                      </div>
                    </div>
                    {v.tableEmpty ? (
                      <>
                        <p className="caption" style={{"margin": "0", "color": "var(--ink-muted)", "maxWidth": "56ch"}}>
                          Dit palet is nog leeg. Kies een kleur en zet hem met Op palet zetten op de tafel.
                        </p>
                      </>
                    ) : null}
                    {(v.bands || []).map((b: any, b__i: number) => (
                      <Fragment key={b__i}>
                        <div className="band" style={{"background": b?.bg, "color": b?.fg}}>
                          {(b?.chips || []).map((c: any, c__i: number) => (
                            <Fragment key={c__i}>
                              <button type="button" className="swatch" aria-pressed={c?.pressed} aria-label={c?.label} style={{"color": b?.fg}} onClick={c?.pick}>
                                <span className="sw-chip" style={{"background": c?.hex, "boxShadow": c?.ring}} />
                                <span className="sw-name">
                                  {c?.name}
                                </span>
                              </button>
                            </Fragment>
                          ))}
                        </div>
                      </Fragment>
                    ))}
                    <div style={{"display": "flex", "flexWrap": "wrap", "gap": "var(--space-2)"}}>
                      <At.Button variant="secondary" size="sm" onClick={v.moveLeft}>
                        Naar links
                      </At.Button>
                      <At.Button variant="secondary" size="sm" onClick={v.moveRight}>
                        Naar rechts
                      </At.Button>
                      <At.Button variant="ghost" size="sm" onClick={v.takeOff}>
                        Van palet halen
                      </At.Button>
                      <At.Button variant="ghost" size="sm" onClick={v.copyPalette}>
                        Palet kopiëren als HEX
                      </At.Button>
                    </div>
                  </div>
                </>
              ) : null}
            </section>
            <aside aria-label="Kleurkaart" style={{"flex": "1 1 300px", "maxWidth": "340px", "display": "flex", "flexDirection": "column", "gap": "var(--space-6)"}}>
              {v.hasSel ? (
                <>
                  <div style={{"display": "flex", "flexDirection": "column", "gap": "var(--space-6)"}}>
                    <div style={{"display": "grid", "gridTemplateColumns": "minmax(0, 1fr) 96px", "gap": "var(--space-3)"}}>
                      <div style={{"height": "168px", "borderRadius": "var(--radius-md)", "background": v.sel?.hex, "boxShadow": "inset 0 0 0 1px rgba(22,22,21,.08)"}} />
                      <div style={{"display": "flex", "flexDirection": "column", "gap": "6px"}}>
                        <div aria-label="De plek en de acht kleuren eromheen" role="img" style={{"display": "grid", "gridTemplateColumns": "repeat(3, minmax(0, 1fr))", "gap": "2px"}}>
                          {(v.sel?.around || []).map((a: any, a__i: number) => (
                            <Fragment key={a__i}>
                              <span style={{"display": "block", "aspectRatio": "1 / 1", "background": a?.hex, "outline": a?.ring, "outlineOffset": "-2px"}} />
                            </Fragment>
                          ))}
                        </div>
                        <span className="caption" style={{"color": "var(--ink-muted)"}}>
                          De plek
                        </span>
                      </div>
                    </div>
                    <div className="at-field">
                      <label className="at-field-label" htmlFor="k-name">
                        Naam
                      </label>
                      <At.Input id="k-name" placeholder={v.sel?.placeholder} value={v.sel?.name} onChange={v.typeName} />
                      {v.sel?.unnamed ? (
                        <>
                          <span className="at-field-hint">
                            Nog geen naam. Tot dan heet de kleur naar waar hij gevonden is.
                          </span>
                        </>
                      ) : null}
                    </div>
                    <dl className="kv">
                      <dt>
                        Gevonden
                      </dt>
                      <dd>
                        {v.sel?.found}
                      </dd>
                      <dt>
                        Bewaard
                      </dt>
                      <dd>
                        {v.sel?.kept}
                      </dd>
                      <dt>
                        HEX
                      </dt>
                      <dd className="numeric">
                        {v.sel?.hexUp}
                      </dd>
                      <dt>
                        RGB
                      </dt>
                      <dd className="numeric">
                        {v.sel?.rgb}
                      </dd>
                      <dt>
                        OKLCH
                      </dt>
                      <dd className="numeric">
                        {v.sel?.oklch}
                      </dd>
                    </dl>
                    <div style={{"display": "flex", "flexDirection": "column", "gap": "var(--space-2)"}}>
                      <span className="micro" style={{"color": "var(--ink-muted)"}}>
                        LEEST ALS
                      </span>
                      <div style={{"display": "flex", "flexWrap": "wrap", "gap": "4px"}}>
                        {(v.sel?.tags || []).map((t: any, t__i: number) => (
                          <Fragment key={t__i}>
                            <span className="tag">
                              {t?.label}
                            </span>
                          </Fragment>
                        ))}
                      </div>
                    </div>
                    <div style={{"display": "flex", "flexDirection": "column", "paddingTop": "var(--space-3)", "borderTop": "1px solid var(--line)"}}>
                      <button type="button" className="act" onClick={v.copyHex}>
                        HEX kopiëren
                      </button>
                      <button type="button" className="act" onClick={v.togglePin}>
                        {v.pinLabel}
                      </button>
                      <button type="button" className="act" onClick={v.toPalette}>
                        {v.paletteLabel}
                      </button>
                      <button type="button" className="act" onClick={v.showSimilar}>
                        Vergelijkbare kleuren
                      </button>
                      <button type="button" className="act" onClick={v.removeSel}>
                        Verwijderen
                      </button>
                    </div>
                  </div>
                </>
              ) : null}
              {v.noSel ? (
                <>
                  <p className="caption" style={{"margin": "0", "color": "var(--ink-muted)"}}>
                    Nog geen kleur gekozen. Kies met Kleur kiezen of Ctrl Alt C een kleur op het scherm; de app bewaart hem met het programma en het venster waarin hij stond.
                  </p>
                </>
              ) : null}
            </aside>
          </div>
        </div>
      </main>
    </div>
  );
}
