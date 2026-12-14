import { defineConfig } from 'vite';

// GitHub Pages serves this repository from https://helix-sys1.github.io/inward-the-bee/,
// so the production build has to be based on that sub-path (otherwise every JS, CSS,
// image, texture, audio and GLB request goes to the domain root and 404s).
// The dev server keeps "/", and VITE_BASE overrides the build base (vercel.json sets it to "/").
export default defineConfig(({ mode }) => ({
  base: process.env.VITE_BASE || (mode === 'production' ? '/inward-the-bee/' : '/'),
  build: {
    rolldownOptions: {
      // Three documents: index.html is the site, a.html is the earlier
      // layout kept for comparison, b.html is the old link and redirects.
      input: { main: 'index.html', a: 'a.html', b: 'b.html' },
      output: {
        // Libraries in their own chunks: they change far less often than the
        // app code, so returning visitors keep them cached across deploys.
        codeSplitting: {
          groups: [
            { name: 'three', test: /node_modules[\/]three[\/]/ },
            { name: 'vendor', test: /node_modules[\/]/ },
          ],
        },
      },
    },
    // three.js on its own is ~575 kB minified (~143 kB gzip); that chunk is expected.
    chunkSizeWarningLimit: 600,
  },
}));
