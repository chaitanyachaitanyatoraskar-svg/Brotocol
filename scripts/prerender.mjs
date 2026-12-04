/**
 * Build-time prerendering (runs after `vite build` and the SSR build).
 *
 * For every indexable page in src/seo/pages.ts:
 *  - renders the React route to HTML with the same component tree as the browser,
 *  - replaces the default head block with that page's own metadata,
 *  - writes dist/<route>/index.html (homepage: dist/index.html).
 *
 * Fails the build instead of shipping a broken page.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(root, 'dist');
const ssrDir = path.join(root, 'dist-ssr');

const fail = (message) => {
  console.error(`\n[prerender] FAILED: ${message}\n`);
  process.exit(1);
};

const { render, getIndexablePages, renderHeadHtml } = await import(
  pathToFileURL(path.join(ssrDir, 'entry-server.js')).href
);

const template = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
const headBlock = /<!-- seo:start[\s\S]*?<!-- seo:end -->/;
const rootTag = '<div id="root"></div>';
if (!headBlock.test(template)) fail('seo:start/seo:end markers missing from dist/index.html');
if (!template.includes(rootTag)) fail('empty <div id="root"></div> missing from dist/index.html');

const pages = getIndexablePages();
const NOT_FOUND_HEADINGS = ['Page Not Found', 'Project Showcase Not Found'];

// Metadata must be unique per page.
for (const field of ['path', 'title', 'description']) {
  const seen = new Map();
  for (const page of pages) {
    if (seen.has(page[field])) fail(`duplicate ${field} "${page[field]}" (${seen.get(page[field])} and ${page.path})`);
    seen.set(page[field], page.path);
  }
}

// vercel.json must expose exactly the prerendered routes (Priority 1: only known
// routes resolve; everything else falls through to the static 404 page).
const vercel = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
const rewrites = new Map((vercel.rewrites ?? []).map((r) => [r.source, r.destination]));
for (const page of pages) {
  if (page.path === '/') continue;
  const destination = rewrites.get(page.path);
  if (destination !== `${page.path}/index.html`) {
    fail(`vercel.json rewrite for ${page.path} should point to ${page.path}/index.html (found ${destination ?? 'none'})`);
  }
  rewrites.delete(page.path);
}
if (rewrites.size > 0) fail(`vercel.json rewrites without a prerendered page: ${[...rewrites.keys()].join(', ')}`);

const outputs = [];
for (const page of pages) {
  if (page.path !== '/' && (page.path.endsWith('/') || !page.path.startsWith('/'))) {
    fail(`invalid path "${page.path}"`);
  }
  let appHtml;
  try {
    appHtml = render(page.path);
  } catch (error) {
    fail(`render error on ${page.path}: ${error instanceof Error ? error.stack : error}`);
  }
  const h1s = [...appHtml.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)].map((m) =>
    m[1].replace(/<[^>]+>/g, '').trim()
  );
  if (h1s.length !== 1) fail(`${page.path} has ${h1s.length} <h1> elements`);
  if (NOT_FOUND_HEADINGS.includes(h1s[0])) fail(`${page.path} rendered a not-found view`);

  const html = template
    .replace(headBlock, renderHeadHtml(page))
    .replace(rootTag, `<div id="root">${appHtml}</div>`);

  const file =
    page.path === '/'
      ? path.join(distDir, 'index.html')
      : path.join(distDir, ...page.path.split('/').filter(Boolean), 'index.html');
  outputs.push({ page, file, html });
}

for (const { file, html } of outputs) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
}

fs.rmSync(ssrDir, { recursive: true, force: true });
console.log(`[prerender] wrote ${outputs.length} pages`);
