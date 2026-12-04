import { siteConfig } from '@/config/site';
import { projectsData, type ProjectRecord } from '@/data/projects';
import { insightsData, type InsightArticle } from '@/data/insights';

/**
 * Single source of truth for page-level SEO.
 * Used by the browser (useDocumentMeta) and by the build-time prerenderer,
 * which also derives sitemap.xml from getIndexablePages().
 */

export interface SeoImage {
  /** Root-relative or absolute URL. */
  url: string;
  width: number;
  height: number;
  alt: string;
}

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export type PageSchemaType = 'WebPage' | 'AboutPage' | 'ContactPage' | 'CollectionPage';

export interface PageSeo {
  /** Canonical path, e.g. "/" or "/about" (no trailing slash except root). */
  path: string;
  title: string;
  description: string;
  ogType: 'website' | 'article';
  image: SeoImage;
  schemaType: PageSchemaType;
  /** Breadcrumb trail for detail pages, starting at Home. */
  breadcrumb?: BreadcrumbItem[];
  /** Present for genuine articles only (no publication dates are available). */
  article?: { headline: string; section: string };
}

export const SITE_URL = siteConfig.integrations.siteUrl.replace(/\/$/, '');

export function absoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//.test(pathOrUrl)) return pathOrUrl;
  return `${SITE_URL}${pathOrUrl.startsWith('/') ? '' : '/'}${pathOrUrl}`;
}

export const DEFAULT_OG_IMAGE: SeoImage = {
  url: '/brotocol-favicon.png',
  width: 512,
  height: 512,
  alt: 'BROTOCOL logo',
};

const HOME_CRUMB: BreadcrumbItem = { name: 'Home', path: '/' };

function page(
  path: string,
  title: string,
  description: string,
  extra: Partial<PageSeo> = {}
): PageSeo {
  return {
    path,
    title,
    description,
    ogType: 'website',
    image: DEFAULT_OG_IMAGE,
    schemaType: 'WebPage',
    ...extra,
  };
}

const division = (name: string, path: string): BreadcrumbItem[] => [
  HOME_CRUMB,
  { name: 'Services', path: '/services' },
  { name, path },
];

const staticPages: PageSeo[] = [
  page(
    '/',
    'NFC Review Cards, QR Ordering & Custom Software | BROTOCOL',
    'BROTOCOL builds Google Review NFC cards, smart menu stands, QR restaurant ordering and custom business software for businesses in Maharashtra and across India.'
  ),
  page(
    '/services',
    'Services: NFC Products, Restaurant Tech & Software | BROTOCOL',
    'Three divisions, one team: BROTOCOL Smart for NFC and QR products, BROTOCOL Hospitality for QR ordering and KOT, and BROTOCOL Systems for custom software.',
    { schemaType: 'CollectionPage' }
  ),
  page(
    '/divisions/smart',
    'Google Review NFC Cards & Smart Menu Stands | BROTOCOL Smart',
    'NFC and QR products that link counters, tables and reception desks to your Google Review page, digital menu and business links, with no app download needed.',
    { breadcrumb: division('BROTOCOL Smart', '/divisions/smart') }
  ),
  page(
    '/divisions/hospitality',
    'QR Restaurant Ordering System with KOT | BROTOCOL Hospitality',
    'Table-side QR ordering for restaurants, cafes and hotels, connected to Kitchen Order Tickets, counter visibility and waiter alerts. Guests order without an app.',
    { breadcrumb: division('BROTOCOL Hospitality', '/divisions/hospitality') }
  ),
  page(
    '/divisions/systems',
    'Custom Software & Business Automation | BROTOCOL Systems',
    'Custom websites, web applications, internal dashboards, REST APIs and workflow automation for businesses outgrowing spreadsheets and manual paperwork.',
    { breadcrumb: division('BROTOCOL Systems', '/divisions/systems') }
  ),
  page(
    '/products',
    'NFC Review Card, Menu Stand & QR Ordering | BROTOCOL Products',
    'Explore BROTOCOL products: the Google Review NFC Card, the Smart Digital Menu Stand, a QR restaurant ordering system, and custom software and automation.',
    { schemaType: 'CollectionPage' }
  ),
  page(
    '/our-work',
    'Our Work: Websites, Platforms & Product Demos | BROTOCOL',
    'Websites, web platforms and product demonstrations built by BROTOCOL, each clearly labelled as a live deployment, web platform, demo or concept project.',
    { schemaType: 'CollectionPage' }
  ),
  page(
    '/case-studies',
    'Case Studies: Websites, Platforms & Product Demos | BROTOCOL',
    'Case studies of websites, web platforms and product demonstrations by BROTOCOL, each labelled as a live deployment, web platform, demo or concept project.',
    { schemaType: 'CollectionPage' }
  ),
  page(
    '/about',
    'About BROTOCOL | Technology Startup in Maharashtra, India',
    'BROTOCOL is a technology startup in Maharashtra building smart NFC products, hospitality software and custom business automation. Meet the team behind it.',
    { schemaType: 'AboutPage' }
  ),
  page(
    '/insights',
    'Insights: NFC, QR Ordering & Automation Guides | BROTOCOL',
    'Practical guides on NFC and QR customer touchpoints, QR ordering in busy kitchens, and when to move from spreadsheets to custom software.',
    { schemaType: 'CollectionPage' }
  ),
  page(
    '/contact',
    'Contact BROTOCOL | Discuss Your Project',
    'Tell us about your NFC product, QR restaurant ordering or custom software requirement. Share your goals and the BROTOCOL team will follow up to scope it.',
    { schemaType: 'ContactPage' }
  ),
  page(
    '/privacy-policy',
    'Privacy Policy | BROTOCOL',
    'How BROTOCOL collects, stores and protects enquiry information, how third-party platforms are involved, and how to request correction or deletion of your data.'
  ),
  page(
    '/terms',
    'Terms & Conditions | BROTOCOL',
    'Terms covering BROTOCOL products and software services, demonstration showcases, lawful use of smart NFC products, and support and maintenance.'
  ),
];

/** SEO titles for case studies; "Demo"/"Concept" mirror each project's status label. */
const caseStudyTitles: Record<string, string> = {
  'terminal-technologies': 'Terminal Technologies: Manufacturer Website Project | BROTOCOL',
  propstudio: 'PropStudio: Property Lead Platform & Portals | BROTOCOL',
  'atelier-build': 'Atelier Build: Architecture Showcase Website | BROTOCOL',
  'restaurant-qr-ordering-system': 'Restaurant QR Ordering System Demo with KOT | BROTOCOL',
  'smart-nfc-google-review-solution': 'Smart NFC Google Review Card Demo | BROTOCOL Smart',
  'digital-menu-stand': 'Smart Digital Menu Stand Demo (NFC + QR) | BROTOCOL',
  'custom-business-management-system': 'Custom Business Management System Concept | BROTOCOL',
  'workflow-automation-application': 'Workflow Automation Application Concept | BROTOCOL',
};

const insightTitles: Record<string, string> = {
  'nfc-and-qr-counter-touchpoints': 'Why Combine NFC and QR at Customer Counters | BROTOCOL Insights',
  'reliable-qr-ordering-in-busy-kitchens': 'QR Ordering Systems That Hold Up at Peak Service | BROTOCOL',
  'when-spreadsheets-need-custom-software': 'When Spreadsheets Need Custom Software | BROTOCOL Insights',
};

export function getCaseStudySeo(project: ProjectRecord): PageSeo {
  const path = `/case-studies/${project.slug}`;
  return page(path, caseStudyTitles[project.slug] ?? `${project.title} | BROTOCOL`, project.shortDescription, {
    image: project.previewImage
      ? {
          url: project.previewImage,
          width: 1440,
          height: 900,
          alt: project.previewAlt ?? `${project.title} preview`,
        }
      : DEFAULT_OG_IMAGE,
    breadcrumb: [HOME_CRUMB, { name: 'Our Work', path: '/our-work' }, { name: project.title, path }],
  });
}

export function getInsightSeo(article: InsightArticle): PageSeo {
  const path = `/insights/${article.slug}`;
  return page(path, insightTitles[article.slug] ?? `${article.title} | BROTOCOL Insights`, article.summary, {
    ogType: 'article',
    breadcrumb: [HOME_CRUMB, { name: 'Insights', path: '/insights' }, { name: article.title, path }],
    article: { headline: article.title, section: article.category },
  });
}

/** Every indexable page: drives prerendering and sitemap.xml. */
export function getIndexablePages(): PageSeo[] {
  return [
    ...staticPages,
    ...projectsData.map(getCaseStudySeo),
    ...insightsData.map(getInsightSeo),
  ];
}

export function getPageSeo(path: string): PageSeo {
  const found = getIndexablePages().find((p) => p.path === path);
  if (!found) throw new Error(`No SEO entry for ${path}`);
  return found;
}
