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

// Structured data must parse and carry the required properties.
const SITE = 'https://www.brotocol.co.in';
for (const { page, html } of outputs) {
  const blocks = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)];
  if (blocks.length !== 1) fail(`${page.path} has ${blocks.length} JSON-LD blocks`);
  let data;
  try {
    data = JSON.parse(blocks[0][1]);
  } catch (error) {
    fail(`${page.path} JSON-LD does not parse: ${error.message}`);
  }
  if (data['@context'] !== 'https://schema.org') fail(`${page.path} JSON-LD @context`);
  const graph = data['@graph'] ?? [];
  const byType = (t) => graph.filter((n) => n['@type'] === t);
  if (byType('Organization').length !== 1 || byType('WebSite').length !== 1) {
    fail(`${page.path} JSON-LD needs one Organization and one WebSite`);
  }
  const webPage = graph.find((n) => String(n['@id']).endsWith('#webpage'));
  const canonical = page.path === '/' ? `${SITE}/` : `${SITE}${page.path}`;
  if (!webPage || webPage.url !== canonical) fail(`${page.path} WebPage url must equal canonical ${canonical}`);
  const urls = JSON.stringify(graph).match(/"(?:url|item|@id)":"[^"]*"/g) ?? [];
  for (const u of urls) {
    if (!u.includes(`"${SITE}`)) fail(`${page.path} JSON-LD has a non-canonical URL: ${u}`);
  }
  const crumbs = byType('BreadcrumbList');
  if (page.breadcrumb && crumbs.length !== 1) fail(`${page.path} missing BreadcrumbList`);
  for (const list of crumbs) {
    list.itemListElement.forEach((item, i) => {
      if (item.position !== i + 1 || !item.name || !item.item) fail(`${page.path} invalid breadcrumb item ${i + 1}`);
    });
  }
  const articles = byType('Article');
  if (Boolean(page.article) !== (articles.length === 1)) fail(`${page.path} Article schema mismatch`);
  for (const a of articles) {
    if (!a.headline || a.headline.length > 110 || !a.image?.length || !a.author) {
      fail(`${page.path} Article needs headline (<=110 chars), image and author`);
    }
    if ('datePublished' in a || 'dateModified' in a) fail(`${page.path} Article must not carry unverified dates`);
  }
  for (const banned of ['LocalBusiness', 'Product', 'AggregateRating', 'Review']) {
    if (byType(banned).length) fail(`${page.path} contains ${banned} schema`);
  }
}

for (const { file, html } of outputs) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
}

// sitemap.xml: generated from the same registry, so it always matches the
// prerendered, indexable, self-canonical pages (no noindex, redirects or 404s).
const sitemapUrls = outputs.map(({ page }) => (page.path === '/' ? `${SITE}/` : `${SITE}${page.path}`));
for (const { page, html } of outputs) {
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  const expected = page.path === '/' ? `${SITE}/` : `${SITE}${page.path}`;
  if (canonical !== expected) fail(`${page.path} canonical ${canonical} does not match sitemap URL ${expected}`);
  if (/<meta name="robots" content="[^"]*noindex/.test(html)) fail(`${page.path} is noindex but would be in the sitemap`);
}
if (new Set(sitemapUrls).size !== sitemapUrls.length) fail('duplicate sitemap URLs');
const sitemap =
  '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  sitemapUrls.map((u) => `  <url>\n    <loc>${u}</loc>\n  </url>\n`).join('') +
  '</urlset>\n';
fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemap);

fs.rmSync(ssrDir, { recursive: true, force: true });
console.log(`[prerender] wrote ${outputs.length} pages and sitemap.xml (${sitemapUrls.length} URLs)`);
