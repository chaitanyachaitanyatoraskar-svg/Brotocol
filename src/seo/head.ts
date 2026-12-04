import { absoluteUrl, type PageSeo } from './pages';
import { buildStructuredData, serializeJsonLd, STRUCTURED_DATA_ID } from './structuredData';

/**
 * Page-specific <head> tags, shared by the prerenderer (serialized to HTML)
 * and useDocumentMeta (applied to the live DOM on client-side navigation).
 */
export type HeadTag =
  | { tag: 'meta'; key: 'name' | 'property'; id: string; content: string }
  | { tag: 'link'; rel: 'canonical'; href: string };

export function buildHeadTags(seo: PageSeo): HeadTag[] {
  const url = absoluteUrl(seo.path === '/' ? '/' : seo.path);
  const image = absoluteUrl(seo.image.url);
  const large = seo.image.width >= 1000;
  const meta = (key: 'name' | 'property', id: string, content: string): HeadTag => ({
    tag: 'meta',
    key,
    id,
    content,
  });

  return [
    meta('name', 'description', seo.description),
    { tag: 'link', rel: 'canonical', href: url },
    meta('property', 'og:type', seo.ogType),
    meta('property', 'og:site_name', 'BROTOCOL'),
    meta('property', 'og:locale', 'en_IN'),
    meta('property', 'og:title', seo.title),
    meta('property', 'og:description', seo.description),
    meta('property', 'og:url', url),
    meta('property', 'og:image', image),
    meta('property', 'og:image:width', String(seo.image.width)),
    meta('property', 'og:image:height', String(seo.image.height)),
    meta('property', 'og:image:alt', seo.image.alt),
    meta('name', 'twitter:card', large ? 'summary_large_image' : 'summary'),
    meta('name', 'twitter:title', seo.title),
    meta('name', 'twitter:description', seo.description),
    meta('name', 'twitter:image', image),
    meta('name', 'twitter:image:alt', seo.image.alt),
  ];
}

const escapeAttr = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

export const escapeText = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Serializes the page head for prerendered HTML. */
export function renderHeadHtml(seo: PageSeo): string {
  const lines = [`<title>${escapeText(seo.title)}</title>`];
  for (const t of buildHeadTags(seo)) {
    lines.push(
      t.tag === 'link'
        ? `<link rel="canonical" href="${escapeAttr(t.href)}" />`
        : `<meta ${t.key}="${t.id}" content="${escapeAttr(t.content)}" />`
    );
  }
  lines.push(
    `<script type="application/ld+json" id="${STRUCTURED_DATA_ID}">${serializeJsonLd(buildStructuredData(seo))}</script>`
  );
  return lines.join('\n    ');
}
