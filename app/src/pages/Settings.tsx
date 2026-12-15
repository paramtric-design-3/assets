// A project: the settings in asset-manager.json in the project folder, and the documents in the folder. Markup from
// Settings.dc.html in the Atelier app template.
import * as At from '../components/atelier';
import { useDC } from '../dc/runtime';
import logo from '../brand/logo.svg';
import Logic from './Settings.logic.js';
import './Settings.css';

export function SettingsPage() {
  const v: any = useDC(Logic);
  return (
    <div className="p-settings" style={{"minHeight": "100vh", "display": "flex", "flexWrap": "wrap", "background": "var(--surface-000)", "color": "var(--ink)", "fontFamily": "var(--font-sans)"}}>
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
              Projecten
            </span>
            <h1 className="at-header-title">
              {v.title}
            </h1>
          </div>
          <div className="at-header-actions" style={{"gap": "var(--space-2)"}}>
            <span className="caption" style={{"color": "var(--ink-muted)", "marginRight": "var(--space-2)"}}>
              {v.saveState}
            </span>
            <At.Button variant="ghost" className="pdf-btn" onClick={v.cancel} disabled={v.clean}>
              Annuleren
            </At.Button>
            <At.Button variant="primary" onClick={v.save} disabled={v.clean}>
              Opslaan
            </At.Button>
          </div>
        </header>
        <div className="g-bar">
          <div style={{"flex": "1 1 auto", "minWidth": "0"}}>
            <At.Tabs items={v.tabs} value={v.tab} onChange={v.pickTab} />
          </div>
        </div>
        <div className="g-body">
          {v.showGeneral ? (
          <div style={{"display": "flex", "flexWrap": "wrap", "gap": "var(--space-12)"}}>
            <form onSubmit={v.submit} style={{"flex": "2 1 480px", "minWidth": "0", "display": "flex", "flexDirection": "column", "gap": "var(--space-8)"}}>
              <section style={{"display": "flex", "flexDirection": "column", "gap": "var(--space-4)"}}>
                <div style={{"display": "grid", "gridTemplateColumns": "repeat(2, minmax(0, 1fr))", "gap": "var(--space-4) var(--space-6)"}}>
                  <div className="at-field">
                    <label className="at-field-label" htmlFor="f-name">
                      Projectnaam
                    </label>
                    <At.Input id="f-name" value={v.f.naam} onChange={v.set.naam} />
                    <span className="at-field-hint">
                      Zoals op de tekeningen.
                    </span>
                  </div>
                  <div className="at-field">
                    <label className="at-field-label" htmlFor="f-client">
                      Opdrachtgever
                    </label>
                    <At.Input id="f-client" placeholder="Naam of bedrijf" value={v.f.opdrachtgever} onChange={v.set.opdrachtgever} />
                  </div>
                  <div className="at-field">
                    <label className="at-field-label" htmlFor="f-addr">
                      Adres
                    </label>
                    <At.Input id="f-addr" placeholder="Straat, huisnummer, plaats" value={v.f.adres} onChange={v.set.adres} />
                    {v.hasAddress ? (
                      <a className="at-field-hint" href={v.siteHref}>
                        Site-analyse van dit adres
                      </a>
                    ) : null}
                  </div>
                  <div className="at-field">
                    <label className="at-field-label" htmlFor="f-phase">
                      Fase
                    </label>
                    <At.Select id="f-phase" options={v.phases} value={v.f.fase} onChange={v.set.fase} />
                  </div>
                </div>
              </section>
              <section style={{"display": "flex", "flexDirection": "column", "gap": "var(--space-4)"}}>
                <At.SectionLabel>
                  Bouwkundige gegevens
                </At.SectionLabel>
                <div style={{"display": "grid", "gridTemplateColumns": "repeat(3, minmax(0, 1fr))", "gap": "var(--space-4) var(--space-6)"}}>
                  <div className="at-field">
                    <label className="at-field-label" htmlFor="f-year">
                      Bouwjaar
                    </label>
                    <At.Input id="f-year" inputMode="numeric" value={v.f.bouwjaar} onChange={v.set.bouwjaar} />
                  </div>
                  <div className="at-field">
                    <label className="at-field-label" htmlFor="f-area">
                      Gebruiksoppervlakte
                    </label>
                    <At.Input id="f-area" inputMode="numeric" value={v.f.oppervlakte} onChange={v.set.oppervlakte} suffix="m²" />
                  </div>
                </div>
                <div style={{"display": "flex", "flexDirection": "column", "gap": "var(--space-3)"}}>
                  <At.Checkbox label="Rijksmonument, vergunning nodig" checked={v.f.monument} onChange={v.set.monument} />
                  <At.Checkbox label="Asbestinventarisatie aanwezig" checked={v.f.asbest} onChange={v.set.asbest} />
                </div>
              </section>
              <section style={{"display": "flex", "flexDirection": "column", "gap": "var(--space-4)"}}>
                <At.SectionLabel>
                  Notities
                </At.SectionLabel>
                <div className="at-field">
                  <label className="at-field-label" htmlFor="f-notes">
                    Uitgangspunten
                  </label>
                  <textarea id="f-notes" className="at-textarea" placeholder="Wensen, randvoorwaarden en afspraken" value={v.f.notities} onChange={v.set.notities} />
                </div>
              </section>
            </form>
          </div>
          ) : null}
          {v.showDocs ? (
            <div style={{"display": "flex", "flexDirection": "column", "gap": "var(--space-4)", "maxWidth": "880px"}}>
              <At.SectionLabel aside={v.docsAside}>
                Documenten
              </At.SectionLabel>
              <table className="at-spec">
                <tbody>
                  {(v.docs || []).map((d: any) => (
                    <tr key={d.key}>
                      <th scope="row"><a href={d.href}>{d.name}</a></th>
                      <td>{d.meta}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {v.noDocs ? (
                <p className="caption" style={{"margin": "0", "color": "var(--ink-muted)"}}>
                  {v.noDocsText}
                </p>
              ) : null}
              <div>
                <At.Button variant="ghost" className="pdf-btn" icon="folder" iconRight={v.none} onClick={v.reveal}>
                  Projectmap openen
                </At.Button>
              </div>
            </div>
          ) : null}
        </div>
      </main>
    </div>
  );
}
