import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { SiteLayout } from '@/components/layout/SiteLayout';
import { HomePage } from '@/pages/HomePage';
import { AboutPage } from '@/pages/AboutPage';
import { ServicesPage } from '@/pages/ServicesPage';
import { DivisionPage } from '@/pages/DivisionPage';
import { ProductsPage } from '@/pages/ProductsPage';
import { OurWorkPage } from '@/pages/OurWorkPage';
import { CaseStudyDetailPage } from '@/pages/CaseStudyDetailPage';
import { ContactPage } from '@/pages/ContactPage';
import { InsightsPage } from '@/pages/InsightsPage';
import { LegalPage } from '@/pages/LegalPage';
import { NotFoundPage } from '@/pages/NotFoundPage';

/** Route tree shared by the browser app and the build-time prerenderer. */
export const AppRoutes: React.FC = () => {
  return (
    <SiteLayout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/services" element={<ServicesPage />} />
        <Route
          path="/divisions/smart"
          element={<DivisionPage divisionId="smart" />}
        />
        <Route
          path="/divisions/hospitality"
          element={<DivisionPage divisionId="hospitality" />}
        />
        <Route
          path="/divisions/systems"
          element={<DivisionPage divisionId="systems" />}
        />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/our-work" element={<OurWorkPage mode="our-work" />} />
        {/* Mirrors the permanent server redirect in vercel.json. */}
        <Route path="/case-studies" element={<Navigate to="/our-work" replace />} />
        <Route
          path="/case-studies/:slug"
          element={<CaseStudyDetailPage />}
        />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/insights" element={<InsightsPage />} />
        <Route path="/insights/:slug" element={<InsightsPage />} />
        <Route path="/privacy-policy" element={<LegalPage doc="privacy" />} />
        <Route path="/terms" element={<LegalPage doc="terms" />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </SiteLayout>
  );
};

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
};

export default App;
