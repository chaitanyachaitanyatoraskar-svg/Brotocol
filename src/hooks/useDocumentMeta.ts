import { useEffect } from 'react';
import { buildHeadTags, type HeadTag } from '@/seo/head';
import { getPageSeo, type PageSeo } from '@/seo/pages';
import {
  buildStructuredData,
  serializeJsonLd,
  STRUCTURED_DATA_ID,
} from '@/seo/structuredData';

/** Metadata for views that must not be indexed (not-found states). */
interface NoindexMeta {
  title: string;
  description: string;
  noindex: true;
}

function upsert(tag: HeadTag): void {
  if (tag.tag === 'link') {
    let link = document.querySelector('link[rel="canonical"]');
    if (!link) {
      link = document.createElement('link');
      link.setAttribute('rel', 'canonical');
      document.head.appendChild(link);
    }
    link.setAttribute('href', tag.href);
    return;
  }
  let meta = document.querySelector(`meta[${tag.key}="${tag.id}"]`);
  if (!meta) {
    meta = document.createElement('meta');
    meta.setAttribute(tag.key, tag.id);
    document.head.appendChild(meta);
  }
  meta.setAttribute('content', tag.content);
}

/**
 * Keeps <head> in sync during client-side navigation.
 * Prerendered HTML already ships the same tags (see src/seo/head.ts),
 * so on first load this only re-applies identical values.
 *
 * Pass a canonical path (looked up in the SEO registry), a PageSeo entry,
 * or a noindex descriptor for not-found views.
 */
export function useDocumentMeta(input: string | PageSeo | NoindexMeta): void {
  const resolved = typeof input === 'string' ? getPageSeo(input) : input;
  const isNoindex = 'noindex' in resolved;
  const path = isNoindex ? '' : resolved.path;
  const { title, description } = resolved;

  useEffect(() => {
    document.title = title;

    if (isNoindex) {
      document.querySelector('meta[name="description"]')?.setAttribute('content', description);
      document.querySelector('meta[property="og:title"]')?.setAttribute('content', title);
      document
        .querySelector('meta[property="og:description"]')
        ?.setAttribute('content', description);
      let robots = document.querySelector('meta[name="robots"]');
      if (!robots) {
        robots = document.createElement('meta');
        robots.setAttribute('name', 'robots');
        document.head.appendChild(robots);
      }
      robots.setAttribute('content', 'noindex');
      document.querySelector('link[rel="canonical"]')?.remove();
      document.getElementById(STRUCTURED_DATA_ID)?.remove();
      return () => {
        document.querySelector('meta[name="robots"]')?.remove();
      };
    }

    const seo = resolved as PageSeo;
    buildHeadTags(seo).forEach(upsert);

    let jsonLd = document.getElementById(STRUCTURED_DATA_ID);
    if (!jsonLd) {
      jsonLd = document.createElement('script');
      jsonLd.id = STRUCTURED_DATA_ID;
      jsonLd.setAttribute('type', 'application/ld+json');
      document.head.appendChild(jsonLd);
    }
    jsonLd.textContent = serializeJsonLd(buildStructuredData(seo));
    return undefined;
    // `resolved` is derived from these primitives; re-run only when they change.
  }, [isNoindex, path, title, description]);
}
