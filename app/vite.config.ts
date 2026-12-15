import { defineConfig, type Plugin } from 'vite';
import { copyFileSync, mkdirSync } from 'node:fs';

/** The Rhino reader (rhino3dm, WebAssembly) is loaded at run time by three.js from public/rhino3dm. */
function rhino3dm(): Plugin {
  return {
    name: 'copy-rhino3dm',
    buildStart() {
      mkdirSync('public/rhino3dm', { recursive: true });
      for (const f of ['rhino3dm.js', 'rhino3dm.wasm']) copyFileSync('node_modules/rhino3dm/' + f, 'public/rhino3dm/' + f);
    },
  };
}

export default defineConfig({ base: './', publicDir: 'public', plugins: [rhino3dm()], server: { port: 1420, strictPort: true } });
