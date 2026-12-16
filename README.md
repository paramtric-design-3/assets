# Asset Manager

Desktop app (Windows) for an architecture office: a library of 3D objects, project settings, linked folders, a reader and editor for documents, shortcuts to websites and programs, and a site analysis. The app looks exactly like the Atelier app template in Claude Design; every screen is one artboard of that template.

This repository is the working Windows app built from that template. Its predecessor, Asset Library, lives in `paramtric-design-3/asset-library`; this app has its own identifier and update feed, so it installs next to it rather than over it.

## Layout

- `app/src/pages/` holds one screen per artboard: `<Name>.tsx` (the markup, one to one from `<Name>.dc.html`), `<Name>.logic.js` (the screen's state and values, the template's logic class) and `<Name>.css` (the screen's own styles, scoped under `.p-<name>`).
- `app/src/components/atelier.tsx` is the Atelier design system's component bundle as React components. `app/src/design/atelier.css` holds the tokens, type and layout grid of the template, and `components.css` the component styles.
- `app/src/dc/runtime.ts` runs a logic class as a React screen, with the same `state`, `setState` and `renderVals()` contract as the template.
- `app/src/library/` reads the linked folders: `store.ts` keeps the index the shell builds (`index_library` in `src-tauri/src/library.rs`), `model.ts` loads and draws 3D files, `pdf.ts`, `epub.ts` and `docx.ts` read and write documents, `actions.ts` opens, reveals and copies files.
- `app/src/site/` is the site analysis engine: data services, imports, statistics, sun, DXF/OBJ/CSV exports.
- `app/src/native.ts` is the bridge to the desktop shell. `app/src-tauri/` is that shell (Tauri 2, Rust).
- `app/scripts/dc2tsx.py` converts an artboard of the template into the three page files. Use it to bring a changed artboard into the app; screens with their own logic (Instellingen, Tools, Site-analyse) and the values changed by hand in their markup then need a careful merge rather than an overwrite.

## What works with real data

Everything comes from the folders linked on **Instellingen**. Each linked folder has a kind (3D objecten, 2D objecten, Materialen, Projecten, PDF-documenten, Templates, Bronnen, Tools); the shell indexes them, and the sidebar search filters the result.

- **Objecten, 2D objecten, Materialen, Templates, Bronnen**: the files of that kind, grouped by subfolder into tabs. A preview is an image with the same name, or `preview.*` / `thumbnail.*` in an object's own folder. *Toevoegen* copies files into the first linked folder of that kind.
- **Object detail**: 3DM, OBJ, STL, GLB and FBX are drawn as lines with three orthographic views and the outer dimensions in cm. Opens the file in its program, shows it in Explorer, copies it to a project, and lists the PDFs, images and other files beside it.
- **Projects**: every subfolder of a linked *Projecten* folder is a project. Settings are saved in `asset-manager.json` in the project folder; the documents tab lists the project's PDF, EPUB and DOCX files.
- **Lezen**: PDF pages are drawn as they are; sentences can be highlighted or underlined, and drawn on. Marks are saved into the PDF as standard annotations, so Acrobat and other readers show them. EPUB marks are saved next to the book in `<book>.epub.marks.json`.
- **Bewerken**: opens a .docx with headings, paragraphs, lists, bold, italic, underline, highlight and alignment, spread over pages, and saves it back as .docx. A document with tables, images or fields is saved as a copy (`… (bewerkt).docx`), because those parts are shown as text only. *Exporteren als pdf* uses the Windows print dialog.
- **Site-analyse**: address, street, postcode or parcel search (PDOK Locatieserver), or a plan boundary from GeoJSON or DXF. Around it the app loads BAG panden, 3D BAG heights and models, Kadastrale percelen, BGT, CBS buurtcijfers 2023 and a year of wind (Open-Meteo, ERA5); sun path and shadows are computed. Exports: SVG and PNG of the map, DXF with layers, OBJ of the 3D BAG within the margin, CSV of the buildings. A project's address opens here from its settings.
- **Kleuren**: *Kleur kiezen* picks a colour anywhere on the screen with the eyedropper; Ctrl+Alt+C does the same from any program while the app runs (Ctrl+Alt+Shift+C also puts it on the open palette). Each colour keeps the program and window title it came from, the time, and the eight pixels around the spot. Views: Dagen, Vastgezet, Spectrum (by hue), Vergelijkbaar (nearest colours in OKLab) and Tafel (a palette on white, mid grey and black). The dial sets how much each view shows. Colours are kept on the computer.
- **Tools**: shortcuts open websites in the browser and start programs; the list is kept on the computer.
- **Instellingen**: the installed version and updates, linked folders with their kind, and a back-up of the settings as JSON.

In a browser (`npm run dev`) the screens show the template's example content instead.

## Run locally

In `app/`: `npm install`, then `npm run dev` for the interface in a browser (the desktop functions fall back or say they need the desktop app), or `npm run desktop:dev` for the desktop app (needs Rust; on Linux the WebKitGTK development packages). `npm run build` type-checks and builds the interface; `cargo test` in `app/src-tauri` tests the shell.

## Development and releases

- Work on a branch and open a pull request into `main`. Pull requests and pushes to `main` run **Check**: the interface build and the shell's tests.
- Every push to `main` runs **Windows build**, which makes the NSIS installer (`AssetManager-setup.exe`, in the run's artifacts). When the signing key is set, the build is signed and published to the `dev-latest` prerelease, the feed of the in-app Development channel.
- **Release** (run by hand with a version number) builds a signed installer and publishes release `v<version>` with `latest.json`, the feed of the Stable channel. See RELEASE-CHECKLIST.md for the keys it needs.
