/*
 * Rebuilds the two files in vendor/ that the page loads as classic scripts:
 *   vendor/board3d.bundle.js  <- src/board3d.mjs + Three.js (tree-shaken, minified)
 *   vendor/chess.min.js       <- chess.js 0.13.4 exposed as window.Chess
 * Run with:  npm install && npm run build:vendor
 * Deploying the site does NOT need this; the built files are committed.
 */
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const common = { bundle: true, minify: true, format: 'iife', target: 'es2020', legalComments: 'none', logLevel: 'info' };

await build({ ...common, entryPoints: [path.join(root, 'src/board3d.mjs')], outfile: path.join(root, 'vendor/board3d.bundle.js') });
await build({
  ...common,
  entryPoints: [path.join(root, 'node_modules/chess.js/chess.js')],
  globalName: 'ChessModule',
  footer: { js: 'window.Chess=ChessModule.Chess;' },
  outfile: path.join(root, 'vendor/chess.min.js')
});
