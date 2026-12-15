# Asset Manager app

Node 22. `npm install`, then:

- `npm run dev`: the interface at http://127.0.0.1:1420, in a browser.
- `npm run build`: type check and production build in `dist/`.
- `npm run desktop:icon` once, then `npm run desktop:dev` or `npm run desktop:build` for the desktop app and its NSIS installer (Rust stable; on Windows the C++ Build Tools and WebView2).

Screens are in `src/pages`; see the README in the repository root for the layout. To bring an artboard from the template into the app, save the artboard's `.dc.html` and run `python3 scripts/dc2tsx.py src/pages <file>.dc.html`.
