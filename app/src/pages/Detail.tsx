// An object of the library: model, views, specifications, materials and documents. Markup from Detail.dc.html in
// the Atelier app template, filled from the file and its folder.
import * as At from '../components/atelier';
import { useDC } from '../dc/runtime';
import logo from '../brand/logo.svg';
import Logic from './Detail.logic.js';
import './Detail.css';

export function DetailPage() {
  const v: any = useDC(Logic);
  return (
    <div className="p-detail" style={{"minHeight": "100vh", "display": "flex", "flexWrap": "wrap", "background": "var(--surface-000)", "color": "var(--ink)", "fontFamily": "var(--font-sans)"}}>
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
            <a href={v.backHref} className="at-header-eyebrow" style={{"textDecoration": "none", "color": "var(--ink-muted)"}}>
              ← {v.backLabel}
            </a>
            <h1 className="at-header-title">
              {v.titleA}{' '}
              <span style={{"color": "var(--ink-muted)"}}>
                {v.titleB}
              </span>
            </h1>
          </div>
          <div className="at-header-actions" style={{"gap": "var(--space-2)", "position": "relative"}}>
            {v.hasSheet ? (
              <At.Button variant="ghost" className="pdf-btn" icon="download" href={v.sheetHref}>
                Productblad pdf
              </At.Button>
            ) : null}
            <At.Button variant="ghost" className="pdf-btn" icon="folder" iconRight={v.none} onClick={v.reveal}>
              Tonen in Verkenner
            </At.Button>
            <At.Button variant="ghost" className="pdf-btn" iconRight={v.none} onClick={v.open}>
              {v.openLabel}
            </At.Button>
            <At.Button variant="primary" onClick={v.toggleProjects} aria-expanded={v.projectsOpen}>
              Toevoegen aan project
            </At.Button>
            {v.showProjects ? (
              <div className="menu" role="menu">
                {(v.projects || []).map((p: any) => (
                  <button key={p.key} type="button" role="menuitem" className="menu-item" onClick={p.pick}>
                    <span>{p.name}</span>
                    <span className="caption" style={{"color": "var(--ink-muted)"}}>{p.meta}</span>
                  </button>
                ))}
                {v.noProjects ? (
                  <a className="menu-item" href="#/instellingen">Koppel eerst een projectmap</a>
                ) : null}
              </div>
            ) : null}
          </div>
        </header>
        <div className="g-body">
          <div style={{"display": "flex", "flexWrap": "wrap", "gap": "var(--space-12)"}}>
            <section style={{"flex": "1 1 420px", "minWidth": "0", "display": "flex", "flexDirection": "column", "gap": "var(--space-6)"}}>
              <div ref={v.viewerRef} style={{"position": "relative", "aspectRatio": "4 / 3", "display": "flex", "alignItems": "center", "justifyContent": "center", "borderRadius": "var(--radius-md)", "background": "var(--surface-000)", "overflow": "hidden"}}>
                {v.showImage ? (
                  <img src={v.image} alt={v.titleA + ' ' + v.titleB} style={{"width": v.imageWidth, "height": v.imageWidth, "objectFit": v.imageFit}} />
                ) : null}
                {v.showArt ? (
                  <svg viewBox="0 0 120 90" width="60%" fill="none" stroke="var(--ink)" strokeWidth="0.8" role="img" aria-label={'Lijntekening ' + v.titleA}>
                    <path d={v.art} />
                  </svg>
                ) : null}
                {v.viewerNote ? (
                  <span className="caption" style={{"position": "absolute", "left": "var(--space-4)", "bottom": "var(--space-3)", "color": "var(--ink-muted)"}}>
                    {v.viewerNote}
                  </span>
                ) : null}
              </div>
              {v.hasViews ? (
                <div style={{"display": "grid", "gridTemplateColumns": "repeat(3, minmax(0, 1fr))", "gap": "var(--space-4)"}}>
                  {(v.views || []).map((f: any) => (
                    <figure key={f.label} style={{"margin": "0", "display": "flex", "flexDirection": "column", "gap": "var(--space-2)"}}>
                      <div style={{"aspectRatio": "1", "display": "flex", "alignItems": "center", "justifyContent": "center", "background": "var(--surface-000)"}}>
                        <img src={f.src} alt={f.label} style={{"width": "100%", "height": "100%", "objectFit": "contain", "mixBlendMode": "multiply"}} />
                      </div>
                      <figcaption className="caption" style={{"color": "var(--ink-muted)"}}>
                        {f.label}
                      </figcaption>
                    </figure>
                  ))}
                </div>
              ) : null}
            </section>
            <section style={{"flex": "1 1 420px", "minWidth": "0", "display": "flex", "flexDirection": "column", "gap": "var(--space-6)"}}>
              <At.Tabs items={v.tabs} value={v.tab} onChange={v.pickTab} />
              <div style={{"display": "flex", "flexWrap": "wrap", "gap": "var(--space-2)"}}>
                <span className="label">
                  {v.kindLabel}
                </span>
                <span className="caption" style={{"color": "var(--ink-muted)"}}>
                  · {v.fileLine}
                </span>
              </div>
              {v.showSpecs ? <At.SpecTable rows={v.specs} /> : null}
              {v.showMaterials ? (
                <div>
                  <At.SectionLabel aside={v.materialsAside}>
                    {v.materialsTitle}
                  </At.SectionLabel>
                  <div style={{"display": "flex", "flexWrap": "wrap", "gap": "var(--space-4)", "marginTop": "var(--space-2)"}}>
                    {(v.materials || []).map((m: any) => (
                      <At.Swatch key={m.key} color={m.color} name={m.name} code={m.code} />
                    ))}
                  </div>
                  {v.noMaterials ? (
                    <p className="caption" style={{"margin": "var(--space-2) 0 0", "color": "var(--ink-muted)"}}>
                      Er staan geen texturen of materiaalbeelden in de map van dit object.
                    </p>
                  ) : null}
                </div>
              ) : null}
              {v.showDocs ? (
                <div>
                  <At.SectionLabel aside={v.docsAside}>
                    Documenten
                  </At.SectionLabel>
                  <table className="at-spec">
                    <tbody>
                      {(v.docs || []).map((d: any) => (
                        <tr key={d.key}>
                          <th scope="row"><a href={d.href} onClick={d.open}>{d.name}</a></th>
                          <td>{d.meta}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {v.noDocs ? (
                    <p className="caption" style={{"margin": "var(--space-2) 0 0", "color": "var(--ink-muted)"}}>
                      Er staan geen documenten in de map van dit object.
                    </p>
                  ) : null}
                </div>
              ) : null}
              {v.showDims ? (
                <div>
                  <At.SectionLabel aside="cm">
                    Afmetingen
                  </At.SectionLabel>
                  <At.SpecTable compact={v.yes} rows={v.dims} />
                </div>
              ) : null}
              <p className="caption" style={{"margin": "0", "color": "var(--ink-muted)"}}>
                {v.footnote}
              </p>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
