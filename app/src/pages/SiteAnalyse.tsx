// The "Site-analyse — locatie, omgeving, zon en wind" screen. Markup from SiteAnalyse.dc.html in the Atelier app template, one to one.
import { Fragment } from 'react';
import * as At from '../components/atelier';
import { useDC } from '../dc/runtime';
import logo from '../brand/logo.svg';
import Logic from './SiteAnalyse.logic.js';
import './SiteAnalyse.css';

export function SiteAnalysePage() {
  const v: any = useDC(Logic);
  return (
    <div className="p-siteanalyse" style={{"height": "100vh", "minHeight": "640px", "display": "flex", "flexWrap": "nowrap", "background": "var(--surface-000)", "color": "var(--ink)", "fontFamily": "var(--font-sans)"}}>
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
        <header className="at-header g-head site-head">
          <div>
            <span className="at-header-eyebrow">
              Tools
            </span>
            <h1 className="at-header-title">
              Site-analyse
            </h1>
          </div>
          <div className="site-search">
            <At.Input icon="search" placeholder="Adres, postcode, straat of perceel" aria-label="Locatie zoeken" value={v.q} onChange={v.typeQ} onFocus={v.openHits} />
            {v.showHits ? (
              <>
                <div className="site-hits" role="listbox" aria-label="Gevonden locaties">
                  {(v.hits || []).map((h: any, h__i: number) => (
                    <Fragment key={h__i}>
                      <button type="button" className="site-hit" role="option" onClick={h?.pick}>
                        <span>
                          {h?.name}
                        </span>
                        <span className="caption muted">
                          {h?.type}
                        </span>
                      </button>
                    </Fragment>
                  ))}
                </div>
              </>
            ) : null}
          </div>
        </header>
        <div className="site-body">
          <aside className="site-panel" aria-label="Instellingen analyse">
            <section>
              <div className="at-section">
                <span>
                  Analysegebied
                </span>
              </div>
              <label className="range">
                <span className="body-sm">
                  Marge rond het plangebied
                </span>
                <span className="numeric">
                  {v.margin} m
                </span>
                <input type="range" min="25" max="250" step="25" value={v.margin} onChange={v.setMargin} aria-label="Marge in meters" />
              </label>
            </section>
            <section>
              <div className="at-section">
                <span>
                  Importeren
                </span>
              </div>
              <div className="row">
                <button type="button" className="btn-sm" onClick={v.importPlan}>
                  <At.Icon name="file" size="16" />
                  Plangrens
                </button>
                <button type="button" className="btn-sm" onClick={v.importLayer}>
                  <At.Icon name="layers" size="16" />
                  Eigen laag
                </button>
              </div>
            </section>
            <section>
              <div className="at-section">
                <span>
                  Thema
                </span>
              </div>
              <div className="segs" role="group" aria-label="Kleur van de gebouwen">
                {(v.themes || []).map((t: any, t__i: number) => (
                  <Fragment key={t__i}>
                    <button type="button" className="seg" aria-pressed={t?.pressed} onClick={t?.pick}>
                      {t?.label}
                    </button>
                  </Fragment>
                ))}
              </div>
            </section>
            <section>
              <div className="at-section">
                <span>
                  Lagen
                </span>
              </div>
              <div className="checks">
                {(v.layerList || []).map((l: any, l__i: number) => (
                  <Fragment key={l__i}>
                    <label className="at-check">
                      <input type="checkbox" checked={l?.on} onChange={l?.toggle} />
                      {l?.label}
                    </label>
                  </Fragment>
                ))}
              </div>
            </section>
            <section>
              <div className="at-section">
                <span>
                  Zon en schaduw
                </span>
              </div>
              <div className="row" style={{"justifyContent": "space-between"}}>
                <span className="body-sm">
                  {v.dateLabel}
                </span>
                <span className="numeric">
                  {v.timeLabel}
                </span>
              </div>
              <input className="slider" type="range" min="300" max="1320" step="15" value={v.minutes} onChange={v.setMinutes} aria-label="Tijd" />
              <div className="row">
                {(v.days || []).map((d: any, d__i: number) => (
                  <Fragment key={d__i}>
                    <button type="button" className="seg" aria-pressed={d?.pressed} onClick={d?.pick}>
                      {d?.label}
                    </button>
                  </Fragment>
                ))}
              </div>
            </section>
            <section>
              <div className="at-section">
                <span>
                  Exporteren
                </span>
              </div>
              <div className="segs" role="group" aria-label="Coördinaten bij export">
                <button type="button" className="seg" aria-pressed={v.frameLocal} onClick={v.pickLocal}>
                  Lokaal
                </button>
                <button type="button" className="seg" aria-pressed={v.frameRd} onClick={v.pickRd}>
                  Rijksdriehoek
                </button>
              </div>
              <div className="row">
                {(v.exports || []).map((x: any, x__i: number) => (
                  <Fragment key={x__i}>
                    <button type="button" className="btn-sm" onClick={x?.run}>
                      <At.Icon name="download" size="16" />
                      {x?.label}
                    </button>
                  </Fragment>
                ))}
              </div>
              <p className="caption muted">
                SVG en PNG tonen de kaart zoals hij in beeld staat. DXF en OBJ bevatten het hele analysegebied; OBJ in meters, z omhoog.
              </p>
            </section>
          </aside>
          <section className="stage" aria-label="Kaart">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox={v.vb} preserveAspectRatio="xMidYMid meet" role="img" aria-label="Kaart van de locatie">
              <rect x="-600" y="-600" width="1200" height="1200" fill="#fbfaf7" />
              {v.showGround ? (
                <>
                  <g>
                    {(v.surfaces || []).map((s: any, s__i: number) => (
                      <Fragment key={s__i}>
                        <path d={s?.d} fill={s?.fill} />
                      </Fragment>
                    ))}
                  </g>
                </>
              ) : null}
              {v.showParcels ? (
                <>
                  <g fill="none" stroke="#161615" strokeOpacity="0.2" strokeWidth="0.5">
                    {(v.parcels || []).map((p: any, p__i: number) => (
                      <Fragment key={p__i}>
                        <path d={p?.d} fill={p?.fill} style={{"pointerEvents": "all", "cursor": "pointer"}} onClick={p?.pick} />
                      </Fragment>
                    ))}
                  </g>
                </>
              ) : null}
              <path d={v.shadowD} fill="#161615" opacity="0.16" />
              {v.showBuildings ? (
                <>
                  <g>
                    {(v.buildings || []).map((b: any, b__i: number) => (
                      <Fragment key={b__i}>
                        <path className="bld" d={b?.d} fill={b?.fill} stroke={b?.stroke} strokeWidth={b?.sw} onClick={b?.pick} />
                      </Fragment>
                    ))}
                  </g>
                </>
              ) : null}
              {v.showOwn ? (
                <>
                  <g fill="rgba(59,106,140,0.08)" stroke="#3b6a8c" strokeWidth="1.2">
                    <path d={v.ownD} />
                  </g>
                </>
              ) : null}
              {v.showArea ? (
                <>
                  <path d={v.areaD} fill="none" stroke="#161615" strokeOpacity="0.5" strokeWidth="0.8" strokeDasharray="4 4" />
                </>
              ) : null}
              {v.showSun ? (
                <>
                  <g fill="none" stroke="#d5593e">
                    <path d={v.sun?.band} fill="#d5593e" fillOpacity="0.1" stroke="none" />
                    <circle cx={v.sun?.cx} cy={v.sun?.cy} r={v.sun?.r} strokeOpacity="0.35" strokeWidth="0.6" strokeDasharray="2 3" />
                    <path d={v.sun?.summer} strokeWidth="1.4" />
                    <path d={v.sun?.equinox} strokeWidth="0.8" strokeOpacity="0.7" />
                    <path d={v.sun?.winter} strokeWidth="1.4" />
                    <circle cx={v.sun?.nx} cy={v.sun?.ny} r={v.sun?.nr} fill="#ffffff" strokeWidth="2" />
                    <text x={v.sun?.sx} y={v.sun?.sy} fontSize={v.fs?.m} fill="#d5593e" stroke="none" textAnchor="middle">
                      21 juni
                    </text>
                    <text x={v.sun?.wx} y={v.sun?.wy} fontSize={v.fs?.m} fill="#d5593e" stroke="none" textAnchor="middle">
                      21 december
                    </text>
                  </g>
                </>
              ) : null}
              {v.showWind ? (
                <>
                  <g fill="none" stroke="#6f9fb5" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d={v.windD} />
                  </g>
                </>
              ) : null}
              <path d={v.planD} fill="none" stroke="#d5593e" strokeWidth="1.6" strokeDasharray="6 3" />
              <g fontFamily="BDO Grotesk, Helvetica, Arial, sans-serif" fill="#161615">
                <rect x={v.tb?.x} y={v.tb?.y} width={v.tb?.w} height={v.tb?.h} fill="#ffffff" fillOpacity="0.94" />
                <text x={v.tb?.tx} y={v.tb?.t1} fontSize={v.fs?.t} fontWeight="500">
                  {v.placeName}
                </text>
                <text x={v.tb?.tx} y={v.tb?.t2} fontSize={v.fs?.s} fillOpacity="0.68">
                  {v.subtitle}
                </text>
                {(v.legend || []).map((l: any, l__i: number) => (
                  <Fragment key={l__i}>
                    <rect x={l?.x} y={l?.y} width={v.fs?.sw} height={v.fs?.sw} fill={l?.fill} stroke="#161615" strokeOpacity="0.2" strokeWidth="0.5" />
                    <text x={l?.tx} y={l?.ty} fontSize={v.fs?.s}>
                      {l?.label}
                    </text>
                  </Fragment>
                ))}
                <path d={v.northD} fill="#161615" />
                <text x={v.north?.x} y={v.north?.y} fontSize={v.fs?.m} textAnchor="middle">
                  N
                </text>
                <rect x={v.scale?.x} y={v.scale?.y} width={v.scale?.half} height={v.fs?.bar} fill="#161615" />
                <rect x={v.scale?.x2} y={v.scale?.y} width={v.scale?.half} height={v.fs?.bar} fill="#ffffff" stroke="#161615" strokeWidth={v.fs?.line} />
                <text x={v.scale?.x} y={v.scale?.ty} fontSize={v.fs?.m}>
                  0
                </text>
                <text x={v.scale?.x3} y={v.scale?.ty} fontSize={v.fs?.m} textAnchor="end">
                  {v.scale?.label}
                </text>
              </g>
            </svg>
            {v.hasNotice ? (
              <>
                <div className="toast" role="status">
                  <span>
                    {v.notice}
                  </span>
                  <button type="button" onClick={v.clearNotice} aria-label="Melding sluiten">
                    Sluiten
                  </button>
                </div>
              </>
            ) : null}
          </section>
          <aside className="site-info" aria-label="Informatie over de locatie">
            <section className="site-block">
              <div className="at-section">
                <span>
                  Locatie
                </span>
              </div>
              <table className="at-spec at-spec-compact">
                <tbody>
                  {(v.locRows || []).map((r: any, r__i: number) => (
                    <Fragment key={r__i}>
                      <tr>
                        <th scope="row">
                          {r?.k}
                        </th>
                        <td>
                          {r?.v}
                        </td>
                      </tr>
                    </Fragment>
                  ))}
                </tbody>
              </table>
              <p className="caption muted src">
                Bron:{' '}
                <a href="https://www.pdok.nl/introductie/-/article/pdok-locatieserver-1" target="_blank" rel="noreferrer">
                  PDOK Locatieserver
                </a>
                ,{' '}
                <a href="https://www.pdok.nl/ogc-apis/-/article/kadastrale-kaart" target="_blank" rel="noreferrer">
                  Kadastrale kaart
                </a>
              </p>
            </section>
            {v.hasSel ? (
              <>
                <section className="site-block">
                  <div className="at-section">
                    <span>
                      Geselecteerd pand
                    </span>
                  </div>
                  <table className="at-spec at-spec-compact">
                    <tbody>
                      {(v.selRows || []).map((r: any, r__i: number) => (
                        <Fragment key={r__i}>
                          <tr>
                            <th scope="row">
                              {r?.k}
                            </th>
                            <td>
                              {r?.v}
                            </td>
                          </tr>
                        </Fragment>
                      ))}
                    </tbody>
                  </table>
                  <p className="caption muted src">
                    Bron:{' '}
                    <a href="https://www.pdok.nl/ogc-apis/-/article/basisregistratie-adressen-en-gebouwen-ba-1" target="_blank" rel="noreferrer">
                      BAG panden
                    </a>
                    ,{' '}
                    <a href="https://docs.3dbag.nl/en/delivery/webservices/" target="_blank" rel="noreferrer">
                      3D BAG
                    </a>
                  </p>
                </section>
              </>
            ) : null}
            <section className="site-block">
              <div className="at-section">
                <span>
                  {v.envTitle}
                </span>
              </div>
              <table className="at-spec at-spec-compact">
                <tbody>
                  {(v.envRows || []).map((r: any, r__i: number) => (
                    <Fragment key={r__i}>
                      <tr>
                        <th scope="row">
                          {r?.k}
                        </th>
                        <td>
                          {r?.v}
                        </td>
                      </tr>
                    </Fragment>
                  ))}
                </tbody>
              </table>
              <div className="bars">
                <span className="caption muted">
                  Functie, naar footprint
                </span>
                {(v.useBars || []).map((i: any, i__i: number) => (
                  <Fragment key={i__i}>
                    <div className="bar">
                      <span className="sw" style={{"background": i?.fill}} />
                      <span className="body-sm">
                        {i?.label}
                      </span>
                      <span className="meter">
                        <span style={{"width": i?.w}} />
                      </span>
                      <span className="numeric">
                        {i?.pct}
                      </span>
                    </div>
                  </Fragment>
                ))}
              </div>
              <div className="bars">
                <span className="caption muted">
                  Bouwjaar
                </span>
                {(v.yearBars || []).map((i: any, i__i: number) => (
                  <Fragment key={i__i}>
                    <div className="bar">
                      <span className="sw" style={{"background": i?.fill}} />
                      <span className="body-sm">
                        {i?.label}
                      </span>
                      <span className="meter">
                        <span style={{"width": i?.w}} />
                      </span>
                      <span className="numeric">
                        {i?.pct}
                      </span>
                    </div>
                  </Fragment>
                ))}
              </div>
              <p className="caption muted src">
                Bron:{' '}
                <a href="https://www.pdok.nl/ogc-apis/-/article/basisregistratie-adressen-en-gebouwen-ba-1" target="_blank" rel="noreferrer">
                  BAG panden
                </a>
                ,{' '}
                <a href="https://docs.3dbag.nl/en/delivery/webservices/" target="_blank" rel="noreferrer">
                  3D BAG
                </a>
                ,{' '}
                <a href="https://www.pdok.nl/ogc-apis/-/article/basisregistratie-grootschalige-topografie-bgt-" target="_blank" rel="noreferrer">
                  BGT
                </a>
              </p>
            </section>
            <section className="site-block">
              <div className="at-section">
                <span>
                  Klimaat
                </span>
              </div>
              <table className="at-spec at-spec-compact">
                <tbody>
                  {(v.climRows || []).map((r: any, r__i: number) => (
                    <Fragment key={r__i}>
                      <tr>
                        <th scope="row">
                          {r?.k}
                        </th>
                        <td>
                          {r?.v}
                        </td>
                      </tr>
                    </Fragment>
                  ))}
                </tbody>
              </table>
              <svg className="rose" viewBox="-100 -100 200 200" role="img" aria-label={v.roseLabel}>
                <circle r="23" fill="none" stroke="#161615" strokeOpacity="0.12" />
                <circle r="46" fill="none" stroke="#161615" strokeOpacity="0.12" />
                <circle r="70" fill="none" stroke="#161615" strokeOpacity="0.12" />
                {(v.rose || []).map((p: any, p__i: number) => (
                  <Fragment key={p__i}>
                    <path d={p?.d} fill={p?.fill} />
                  </Fragment>
                ))}
                <text x="0" y="-82" textAnchor="middle" fontSize="11" fill="#161615" fillOpacity="0.68">
                  N
                </text>
                <text x="86" y="4" textAnchor="middle" fontSize="11" fill="#161615" fillOpacity="0.68">
                  O
                </text>
                <text x="0" y="90" textAnchor="middle" fontSize="11" fill="#161615" fillOpacity="0.68">
                  Z
                </text>
                <text x="-86" y="4" textAnchor="middle" fontSize="11" fill="#161615" fillOpacity="0.68">
                  W
                </text>
              </svg>
              <p className="caption muted src">
                Uurwaarden {v.windYear}, ERA5-heranalyse via{' '}
                <a href="https://open-meteo.com/en/docs/historical-weather-api" target="_blank" rel="noreferrer">
                  Open-Meteo
                </a>
                . Geschikt voor de richting, niet voor windhinder op straatniveau.
              </p>
            </section>
            <section className="site-block">
              <div className="at-section">
                <span>
                  {v.buurtTitle}
                </span>
              </div>
              <table className="at-spec at-spec-compact">
                <tbody>
                  {(v.buurtRows || []).map((r: any, r__i: number) => (
                    <Fragment key={r__i}>
                      <tr>
                        <th scope="row">
                          {r?.k}
                        </th>
                        <td>
                          {r?.v}
                        </td>
                      </tr>
                    </Fragment>
                  ))}
                </tbody>
              </table>
              <p className="caption muted src">
                Bron:{' '}
                <a href="https://www.pdok.nl/ogc-apis/-/article/cbs-wijken-en-buurten" target="_blank" rel="noreferrer">
                  CBS Wijken en Buurten 2023
                </a>
                .
              </p>
            </section>
            <section className="site-block">
              <div className="at-section">
                <span>
                  Nog niet automatisch
                </span>
              </div>
              <p className="caption muted">
                Omgevingsplan en bestemming, geluid, bodem en het AHN-hoogtemodel. Die staan op het Omgevingsloket en in de BRO.
              </p>
            </section>
          </aside>
        </div>
      </main>
    </div>
  );
}
