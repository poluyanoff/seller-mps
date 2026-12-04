import * as esbuild from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { PAGES, pageHtml } from './pages.mjs';

/* Собирает каждую страницу в один HTML-файл: dist-single/<имя>.html.
   JS, CSS, шрифты и картинки внутри, открывается двойным кликом без сервера.
   Переходы между страницами (../main/, ../tariffs/) в одиночных файлах не работают — для них нужен сайт. */
await mkdir('dist-single', { recursive: true });
for (const name of PAGES) {
  const result = await esbuild.build({
    entryPoints: [`pages/${name}/main.js`], bundle: true, write: false, outdir: 'out', entryNames: 'app',
    format: 'iife', minify: true, logLevel: 'info', loader: { '.png': 'dataurl', '.svg': 'dataurl' }
  });
  const js = result.outputFiles.find(f => f.path.endsWith('.js')).text.replace(/<\/script/gi, '<\\/script');
  const css = result.outputFiles.find(f => f.path.endsWith('.css')).text;
  const html = (await pageHtml(name))
    .replace('<link rel="stylesheet" href="./app.css">', () => `<style>${css}</style>`)
    .replace('<script type="module" src="./app.js"></script>', () => `<script>${js}</script>`);
  await writeFile(`dist-single/${name}.html`, html);
  console.log(`dist-single/${name}.html: ${(html.length / 1048576).toFixed(1)} МБ`);
}
