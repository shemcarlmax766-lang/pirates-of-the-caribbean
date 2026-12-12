import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const [shell, css] = await Promise.all([
  readFile(resolve(root, 'index.html'), 'utf8'),
  readFile(resolve(root, 'css/style.css'), 'utf8'),
]);
const { outputFiles } = await build({
  entryPoints: [resolve(root, 'js/main.js')],
  bundle: true,
  write: false,
  format: 'iife',
  target: ['es2020'],
  minify: true,
  legalComments: 'none',
});
const inlineScript = outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const bootstrap = `function showOfflineError(error) {
  console.error('Game startup error:', error);
  let box = document.getElementById('offline-startup-error');
  if (!box) {
    box = document.createElement('section');
    box.id = 'offline-startup-error';
    box.style.cssText = 'position:fixed;z-index:99999;inset:0;display:grid;place-content:center;padding:24px;background:#081525;color:#fff;font:16px/1.5 system-ui,sans-serif;text-align:center';
    document.body.appendChild(box);
  }
  box.innerHTML = '<h1>The game could not start</h1><p>Try opening this file in the latest Chrome, Edge, Firefox, or Safari. If it still fails, run the included local launcher instead.</p><pre style="white-space:pre-wrap;color:#ffd18a"></pre>';
  box.querySelector('pre').textContent = String(error && (error.message || error) || 'Unknown startup error');
}
window.addEventListener('error', event => showOfflineError(event.error || event.message));
window.addEventListener('unhandledrejection', event => showOfflineError(event.reason));
try {\n${inlineScript}\n} catch (error) { showOfflineError(error); }`;
const html = shell
  .replace('<link rel="stylesheet" href="css/style.css">', `<style>\n${css}\n</style>`)
  .replace('<script type="module" src="js/main.js"></script>', `<script>\n${bootstrap}\n</script>`);
if (html.includes('<link rel="stylesheet" href="css/style.css">') || html.includes('<script type="module" src="js/main.js"></script>')) {
  throw new Error('Could not inline the stylesheet and game entry point from index.html');
}
await writeFile(resolve(root, 'offline.html'), html);
console.log('Built offline.html — open it directly in a modern browser; no server or sign-in required.');
