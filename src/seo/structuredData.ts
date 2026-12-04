import { getConfiguredSocialLinks, siteConfig } from '@/config/site';
import { absoluteUrl, SITE_URL, type PageSeo } from './pages';

/**
 * JSON-LD for each page, built only from verified site data.
 * Deliberately omitted: address, telephone, email, founder, ratings/reviews,
 * LocalBusiness, Product and any publication dates.
 */

const ORG_ID = `${SITE_URL}/#organization`;
const WEBSITE_ID = `${SITE_URL}/#website`;

type JsonLd = Record<string, unknown>;

function organization(): JsonLd {
  const sameAs = getConfiguredSocialLinks().map((link) => link.url);
  return {
    '@type': 'Organization',
    '@id': ORG_ID,
    name: siteConfig.brand.name,
    url: `${SITE_URL}/`,
    logo: {
      '@type': 'ImageObject',
      url: absoluteUrl('/brotocol-favicon.png'),
      width: 512,
      height: 512,
    },
    description: siteConfig.brand.shortDescription,
    slogan: siteConfig.brand.tagline,
    areaServed: [
      { '@type': 'State', name: 'Maharashtra' },
      { '@type': 'Country', name: 'India' },
    ],
    ...(sameAs.length > 0 ? { sameAs } : {}),
  };
}

function website(): JsonLd {
  return {
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    url: `${SITE_URL}/`,
    name: siteConfig.brand.name,
    publisher: { '@id': ORG_ID },
    inLanguage: 'en-IN',
  };
}

export function buildStructuredData(seo: PageSeo): JsonLd {
  const url = absoluteUrl(seo.path);
  const pageId = `${url}#webpage`;
  const image = absoluteUrl(seo.image.url);

  const webPage: JsonLd = {
    '@type': seo.schemaType,
    '@id': pageId,
    url,
    name: seo.title,
    description: seo.description,
    isPartOf: { '@id': WEBSITE_ID },
    primaryImageOfPage: { '@type': 'ImageObject', url: image },
    inLanguage: 'en-IN',
    ...(seo.path === '/' || seo.path === '/about' ? { about: { '@id': ORG_ID } } : {}),
    ...(seo.breadcrumb ? { breadcrumb: { '@id': `${url}#breadcrumb` } } : {}),
  };

  const graph: JsonLd[] = [organization(), website(), webPage];

  if (seo.breadcrumb) {
    graph.push({
      '@type': 'BreadcrumbList',
      '@id': `${url}#breadcrumb`,
      itemListElement: seo.breadcrumb.map((crumb, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: crumb.name,
        item: absoluteUrl(crumb.path),
      })),
    });
  }

  if (seo.article) {
    graph.push({
      '@type': 'Article',
      '@id': `${url}#article`,
      headline: seo.article.headline,
      description: seo.description,
      articleSection: seo.article.section,
      image: [image],
      author: { '@id': ORG_ID },
      publisher: { '@id': ORG_ID },
      mainEntityOfPage: { '@id': pageId },
      inLanguage: 'en-IN',
    });
  }

  return { '@context': 'https://schema.org', '@graph': graph };
}

/** Safe to embed inside <script type="application/ld+json">. */
export function serializeJsonLd(data: JsonLd): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

export const STRUCTURED_DATA_ID = 'structured-data';
