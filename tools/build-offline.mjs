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
const html = shell
  .replace('<link rel="stylesheet" href="css/style.css">', `<style>\n${css}\n</style>`)
  .replace('<script type="module" src="js/main.js"></script>', `<script>\n${inlineScript}\n</script>`);
if (html.includes('<link rel="stylesheet" href="css/style.css">') || html.includes('<script type="module" src="js/main.js"></script>')) {
  throw new Error('Could not inline the stylesheet and game entry point from index.html');
}
await writeFile(resolve(root, 'offline.html'), html);
console.log('Built offline.html — open it directly in a modern browser; no server or sign-in required.');
