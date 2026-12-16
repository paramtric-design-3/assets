# Release checklist

## Once: signing keys

Updates are only installed when they are signed. Set these in the repository settings (Settings → Secrets and variables → Actions):

- secret `TAURI_SIGNING_PRIVATE_KEY`, and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` if the key has one;
- variable `TAURI_UPDATER_PUBLIC_KEY`, the matching public key.

The same key pair as in `asset-library` can be reused, or a new one made with `npx tauri signer generate`. Without them, **Windows build** still makes an unsigned installer, but no update feed.

## Each release

- [ ] **Check** passes on `main` (interface build and `cargo test`).
- [ ] The installer from the latest **Windows build** installs, starts, and the window title reads Asset Manager.
- [ ] Instellingen: link a 3D objecten, a Projecten and a PDF-documenten folder; the counts in the sidebar match the folders.
- [ ] Objecten: previews show, a 3DM and an OBJ open on the detail screen with three views and plausible dimensions, *Openen* starts Rhino.
- [ ] Projects: settings saved, closed and reopened; `asset-manager.json` is in the project folder.
- [ ] Lezen: a PDF with marks saved opens in Acrobat with the same highlights; an EPUB keeps its marks after a restart.
- [ ] Bewerken: a .docx edited and saved opens in Word with headings, lists and bold intact.
- [ ] Kleuren: Ctrl+Alt+C over Rhino and over a Chrome tab keeps the colour with the right program and window title; *Kleur kiezen* works; the colours are still there after a restart.
- [ ] Site-analyse: search an address, all sources load, and SVG, PNG, DXF, OBJ and CSV open in a browser, AutoCAD and Rhino.
- [ ] Run **Release** with the version number; afterwards an older installation offers the update and restarts into the new version.
