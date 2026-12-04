import { readFile, access } from 'node:fs/promises';

/* Список страниц проекта. Каждая живёт в pages/<имя>/ с точкой входа main.js,
   собирается в dist/<имя>/ и открывается по адресу /<имя>/. */
export const PAGES = ['old', 'main', 'tariffs'];

const exists = path => access(path).then(() => true, () => false);

/* HTML страницы: общий шаблон pages/template.html + необязательный pages/<имя>/head.html (доп. теги в <head>) */
export async function pageHtml(name) {
  let html = await readFile('pages/template.html', 'utf8');
  const head = `pages/${name}/head.html`;
  if (await exists(head)) html = html.replace('</head>', `${await readFile(head, 'utf8')}</head>`);
  return html;
}
