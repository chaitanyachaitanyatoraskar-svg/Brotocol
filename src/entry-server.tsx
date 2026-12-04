import React from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { AppRoutes } from './App';

/**
 * Build-time only: renders a route to HTML for prerendering.
 * Uses the same route tree as the browser app so hydration matches.
 */
export function render(url: string): string {
  return renderToString(
    <React.StrictMode>
      <StaticRouter location={url}>
        <AppRoutes />
      </StaticRouter>
    </React.StrictMode>
  );
}

// Re-exported so the prerender script uses the exact same SEO data as the app.
export { getIndexablePages } from './seo/pages';
export { renderHeadHtml } from './seo/head';
