// The "Documenteditor — .docx bewerken" screen. Markup from Editor.dc.html in the Atelier app template, one to one.
import { Fragment } from 'react';
import * as At from '../components/atelier';
import { useDC } from '../dc/runtime';
import logo from '../brand/logo.svg';
import Logic from './Editor.logic.js';
import './Editor.css';

export function EditorPage() {
  const v: any = useDC(Logic);
  return (
    <div className="p-editor" style={{"height": "100vh", "minHeight": "640px", "display": "flex", "flexWrap": "nowrap", "background": "var(--surface-000)", "color": "var(--ink)", "fontFamily": "var(--font-sans)"}}>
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
            <div style={{"display": "flex", "alignItems": "baseline", "gap": "var(--space-3)", "minWidth": "0"}}>
              <label htmlFor="doc-title" style={{"position": "absolute", "width": "1px", "height": "1px", "overflow": "hidden", "clip": "rect(0 0 0 0)"}}>
                Documenttitel
              </label>
              <input id="doc-title" className="title" value={v.title} onChange={v.typeTitle} style={{"minWidth": "4ch", "width": "auto", "fieldSizing": "content", "maxWidth": "100%", "padding": "2px 4px", "marginLeft": "-4px", "border": "0", "borderRadius": "var(--radius-sm)", "background": "transparent", "color": "var(--ink)", "outlineOffset": "2px"}} />
              <span className="body-sm" style={{"flex": "none", "marginLeft": "calc(var(--space-3) * -1 + 2px)", "color": "var(--ink-muted)"}}>
                .docx
              </span>
            </div>
            <div style={{"display": "flex", "alignItems": "center", "gap": "var(--space-3)"}}>
              {v.msg ? (
                <span className="caption" role="status" style={{"color": "var(--ink-muted)", "maxWidth": "48ch"}}>
                  {v.msg}
                </span>
              ) : null}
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
                    {v.docMode ? (
                      <>
                        <button type="button" role="menuitem" onClick={v.newDoc}>
                          <span>
                            Nieuw document
                          </span>
                        </button>
                        {v.canOpen ? (
                          <button type="button" role="menuitem" onClick={v.openOther}>
                            <span>
                              Openen…
                            </span>
                          </button>
                        ) : null}
                      </>
                    ) : null}
                    <button type="button" role="menuitem" onClick={v.save}>
                      <span>
                        Opslaan
                      </span>
                      <span className="micro" style={{"color": "var(--ink-muted)"}}>
                        CTRL S
                      </span>
                    </button>
                    <button type="button" role="menuitem" onClick={v.saveCopy}>
                      <span>
                        {v.copyLabel}
                      </span>
                    </button>
                    <button type="button" role="menuitem" onClick={v.exportPdf}>
                      <span>
                        Exporteren als pdf
                      </span>
                    </button>
                    {v.showReveal ? (
                      <button type="button" role="menuitem" onClick={v.revealFile}>
                        <span>
                          Tonen in Verkenner
                        </span>
                      </button>
                    ) : null}
                    {v.showRecent ? (
                      <>
                        <span className="dd-sep micro" role="presentation">
                          Documenten
                        </span>
                        {(v.recent || []).map((d: any, d__i: number) => (
                          <Fragment key={d__i}>
                            <button type="button" role="menuitem" aria-current={d?.current} onClick={d?.pick}>
                              <span>
                                {d?.title}
                              </span>
                            </button>
                          </Fragment>
                        ))}
                      </>
                    ) : null}
                  </div>
                </>
              ) : null}
            </div>
            <button type="button" className="menu">
              Bewerken
            </button>
            <button type="button" className="menu">
              Beeld
            </button>
            <button type="button" className="menu">
              Invoegen
            </button>
            <button type="button" className="menu">
              Opmaak
            </button>
            <button type="button" className="menu">
              Extra
            </button>
            <button type="button" className="menu">
              Tabellen
            </button>
          </nav>
        </div>
        <div role="toolbar" aria-label="Opmaak" style={{"boxSizing": "border-box", "minHeight": "var(--grid-bar)", "display": "flex", "flexWrap": "wrap", "alignItems": "center", "gap": "2px", "marginLeft": "var(--grid-gutter)", "padding": "var(--space-2) var(--space-4)", "background": "#f3f2ee"}}>
          <button type="button" className="tb" aria-label="Ongedaan maken" title="Ongedaan maken" onMouseDown={v.cmd?.undo}>
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M7 5L3.5 8.5 7 12M4 8.5h8a4.5 4.5 0 0 1 0 9H9" />
            </svg>
          </button>
          <button type="button" className="tb" aria-label="Opnieuw" title="Opnieuw" onMouseDown={v.cmd?.redo}>
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M13 5l3.5 3.5L13 12M16 8.5H8a4.5 4.5 0 0 0 0 9h3" />
            </svg>
          </button>
          <span className="tb-sep" aria-hidden="true" />
          <button type="button" className="tb" aria-label="Knippen" title="Knippen" onMouseDown={v.cmd?.cut}>
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
              <circle cx="6" cy="15" r="2.5" />
              <circle cx="14" cy="15" r="2.5" />
              <path d="M7.8 13.2L15 3M12.2 13.2L5 3" />
            </svg>
          </button>
          <button type="button" className="tb" aria-label="Kopiëren" title="Kopiëren" onMouseDown={v.cmd?.copy}>
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
              <rect x="7" y="7" width="10" height="10" rx="1.5" />
              <path d="M13 7V4.5A1.5 1.5 0 0 0 11.5 3h-7A1.5 1.5 0 0 0 3 4.5v7A1.5 1.5 0 0 0 4.5 13H7" />
            </svg>
          </button>
          <span className="tb-sep" aria-hidden="true" />
          <label htmlFor="tb-style" style={{"position": "absolute", "width": "1px", "height": "1px", "overflow": "hidden", "clip": "rect(0 0 0 0)"}}>
            Tekststijl
          </label>
          <select id="tb-style" className="tb-select" style={{"width": "136px"}} onChange={v.setBlock} value={v.block}>
            <option value="p">
              Normale tekst
            </option>
            <option value="h2">
              Titel
            </option>
            <option value="h3">
              Kop
            </option>
          </select>
          <span className="tb-sep" aria-hidden="true" />
          <label htmlFor="tb-font" style={{"position": "absolute", "width": "1px", "height": "1px", "overflow": "hidden", "clip": "rect(0 0 0 0)"}}>
            Lettertype
          </label>
          <select id="tb-font" className="tb-select" style={{"width": "140px"}} onChange={v.setFont} value={v.font}>
            <option value="sans">
              BDO Grotesk
            </option>
            <option value="mono">
              Geist Mono
            </option>
          </select>
          <span className="tb-sep" aria-hidden="true" />
          <label htmlFor="tb-size" style={{"position": "absolute", "width": "1px", "height": "1px", "overflow": "hidden", "clip": "rect(0 0 0 0)"}}>
            Lettergrootte
          </label>
          <select id="tb-size" className="tb-select numeric" style={{"width": "64px"}} onChange={v.setSize} value={v.size}>
            <option value="10">
              10
            </option>
            <option value="11">
              11
            </option>
            <option value="12">
              12
            </option>
            <option value="14">
              14
            </option>
            <option value="16">
              16
            </option>
          </select>
          <span className="tb-sep" aria-hidden="true" />
          <button type="button" className="tb" aria-label="Vet" title="Vet" onMouseDown={v.cmd?.bold} style={{"fontWeight": "700", "fontSize": "15px"}}>
            B
          </button>
          <button type="button" className="tb" aria-label="Cursief" title="Cursief" onMouseDown={v.cmd?.italic} style={{"fontStyle": "italic", "fontSize": "15px"}}>
            I
          </button>
          <button type="button" className="tb" aria-label="Onderstrepen" title="Onderstrepen" onMouseDown={v.cmd?.underline} style={{"textDecoration": "underline", "fontSize": "15px"}}>
            U
          </button>
          <button type="button" className="tb" aria-label="Markeren" title="Markeren" onMouseDown={v.cmd?.highlight}>
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12l6-8 4 3-6 8H5z" />
              <path d="M3 17h14" strokeWidth="2.5" />
            </svg>
          </button>
          <span className="tb-sep" aria-hidden="true" />
          <button type="button" className="tb" aria-label="Opsomming" title="Opsomming" onMouseDown={v.cmd?.list}>
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
              <path d="M8 5h9M8 10h9M8 15h9" />
              <circle cx="4" cy="5" r=".8" fill="currentColor" />
              <circle cx="4" cy="10" r=".8" fill="currentColor" />
              <circle cx="4" cy="15" r=".8" fill="currentColor" />
            </svg>
          </button>
          <button type="button" className="tb" aria-label="Links uitlijnen" title="Links uitlijnen" onMouseDown={v.cmd?.left}>
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
              <path d="M3 5h14M3 9h9M3 13h14M3 17h9" />
            </svg>
          </button>
          <button type="button" className="tb" aria-label="Centreren" title="Centreren" onMouseDown={v.cmd?.center}>
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
              <path d="M3 5h14M5.5 9h9M3 13h14M5.5 17h9" />
            </svg>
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
          <section aria-label="Pagina's" onScroll={v.onScroll} style={{"flex": "1 1 auto", "display": "flex", "flexDirection": "column", "alignItems": "center", "gap": "var(--space-6)", "padding": "var(--space-8) var(--space-6) var(--space-12)", "background": "#f3f2ee", "overflow": "auto"}}>
            {v.template ? (
              <>
                <div className="page" id="page-1" contentEditable="true" spellCheck="true" role="textbox" aria-multiline="true" aria-label="Documenttekst pagina 1" onInput={v.dirty} style={{"flex": "none", "boxSizing": "border-box", "width": "680px", "maxWidth": "100%", "minHeight": "880px", "padding": "72px 80px", "background": "var(--surface-000)", "boxShadow": "var(--shadow-overlay)", "fontFamily": v.fontStack, "fontSize": v.sizePx, "lineHeight": "1.6", "color": "var(--ink)"}} suppressContentEditableWarning>
                  <h2>
                    Projectomschrijving Woning Bloemendaal
                  </h2>
                  <p>
                    De woning aan de Bloemendaalseweg heeft bouwjaar 1932 en is een gemeentelijk monument. De opdrachtgever wil de begane grond openen naar de tuin en de eerste verdieping indelen met drie slaapkamers en een badkamer.
                  </p>
                  <h3>
                    Uitgangspunten
                  </h3>
                  <p>
                    De voorgevel en de kap blijven ongewijzigd. Nieuwe kozijnen aan de achterzijde worden uitgevoerd in hardhout, dekkend geschilderd in de kleur van de bestaande kozijnen. De aanbouw krijgt een gevel van handvorm baksteen in wildverband.
                  </p>
                  <ul>
                    <li>
                      Vloeroppervlak aanbouw: 18 m²
                    </li>
                    <li>
                      Vrije hoogte aanbouw: 2.900 mm
                    </li>
                    <li>
                      Vloer: eiken plank, 20 mm, geolied
                    </li>
                  </ul>
                  <h3>
                    Planning
                  </h3>
                  <p>
                    Het definitief ontwerp is gereed in december 2026. De aanvraag voor de omgevingsvergunning volgt in januari 2027. Het is verstandig om het sonderingsrapport vóór die datum op te vragen, zodat de fundering van de aanbouw in de aanvraag kan worden meegenomen.
                  </p>
                </div>
                <div className="page" id="page-2" contentEditable="true" spellCheck="true" role="textbox" aria-multiline="true" aria-label="Documenttekst pagina 2" onInput={v.dirty} style={{"flex": "none", "boxSizing": "border-box", "width": "680px", "maxWidth": "100%", "minHeight": "880px", "padding": "72px 80px", "background": "var(--surface-000)", "boxShadow": "var(--shadow-overlay)", "fontFamily": v.fontStack, "fontSize": v.sizePx, "lineHeight": "1.6", "color": "var(--ink)"}} suppressContentEditableWarning>
                  <h3 style={{"marginTop": "0"}}>
                    Bijlagen
                  </h3>
                  <ul>
                    <li>
                      Plattegronden bestaand en nieuw, schaal 1:50
                    </li>
                    <li>
                      Gevels en doorsneden, schaal 1:50
                    </li>
                    <li>
                      Kozijnstaat achtergevel
                    </li>
                    <li>
                      Rapport bouwhistorie, gemeente Bloemendaal
                    </li>
                  </ul>
                </div>
              </>
            ) : null}
            {(v.docPages || []).map((p: any, p__i: number) => (
              <Fragment key={p__i}>
                <div className="page" id={p?.id} contentEditable="true" spellCheck="true" role="textbox" aria-multiline="true" aria-label={p?.label} onInput={v.dirty} style={{"flex": "none", "boxSizing": "border-box", "width": "680px", "maxWidth": "100%", "minHeight": "880px", "padding": "72px 80px", "background": "var(--surface-000)", "boxShadow": "var(--shadow-overlay)", "fontFamily": v.fontStack, "fontSize": v.sizePx, "lineHeight": "1.6", "color": "var(--ink)"}} suppressContentEditableWarning>
                </div>
              </Fragment>
            ))}
            {(v.extraPages || []).map((p: any, p__i: number) => (
              <Fragment key={p__i}>
                <div className="page" id={p?.id} contentEditable="true" spellCheck="true" role="textbox" aria-multiline="true" aria-label={p?.label} onInput={v.dirty} style={{"flex": "none", "boxSizing": "border-box", "width": "680px", "maxWidth": "100%", "minHeight": "880px", "padding": "72px 80px", "background": "var(--surface-000)", "boxShadow": "var(--shadow-overlay)", "fontFamily": v.fontStack, "fontSize": v.sizePx, "lineHeight": "1.6", "color": "var(--ink)"}} suppressContentEditableWarning />
              </Fragment>
            ))}
          </section>
          <nav aria-label="Paginanavigatie" style={{"position": "absolute", "right": "var(--space-6)", "bottom": "var(--space-6)", "display": "flex", "flexDirection": "column", "alignItems": "flex-end", "gap": "var(--space-3)"}}>
            <div style={{"display": "flex", "flexDirection": "column", "gap": "var(--space-2)", "maxHeight": "420px", "marginRight": "-4px", "padding": "4px", "overflowY": "auto"}}>
              {(v.thumbs || []).map((t: any, t__i: number) => (
                <Fragment key={t__i}>
                  <button type="button" className="thumb" aria-current={t?.current} aria-label={t?.label} title={t?.label} onClick={t?.go}>
                    {t?.filled ? (
                      <>
                        <span className="thumb-line" style={{"width": "80%", "height": "4px"}} />
                        <span className="thumb-line" style={{"width": "55%", "height": "4px", "marginBottom": "3px"}} />
                        <span className="thumb-line" style={{"width": "90%"}} />
                        <span className="thumb-line" style={{"width": "75%"}} />
                        <span className="thumb-line" style={{"width": "85%"}} />
                        <span className="thumb-line" style={{"width": "60%"}} />
                      </>
                    ) : null}
                    <span className="thumb-num" aria-hidden="true">
                      {t?.n}
                    </span>
                  </button>
                </Fragment>
              ))}
            </div>
            <div style={{"display": "flex", "flexDirection": "column-reverse", "alignItems": "flex-end", "gap": "var(--space-3)"}}>
              <button type="button" className="pn-add" aria-label="Pagina toevoegen" title="Pagina toevoegen" onClick={v.addPage}>
                <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
                  <path d="M10 4v12M4 10h12" />
                </svg>
              </button>
            </div>
          </nav>
        </div>
      </main>
    </div>
  );
}
