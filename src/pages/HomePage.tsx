import React from 'react';
import { HeroSection } from '@/components/hero/HeroSection';
import { ServiceMarquee } from '@/components/services/ServiceMarquee';
import { ServicesSection } from '@/components/services/ServicesSection';
import { AboutSection } from '@/components/about/AboutSection';
import { ApproachSection } from '@/components/services/ApproachSection';
import { PortfolioSection } from '@/components/portfolio/PortfolioSection';
import { TeamSection } from '@/components/team/TeamSection';
import { IndustriesAndWhySection } from '@/components/services/IndustriesAndWhySection';
import { FaqSection } from '@/components/faq/FaqSection';
import { FinalCtaBanner } from '@/components/contact/FinalCtaBanner';
import { ContactSection } from '@/components/contact/ContactSection';
import { useDocumentMeta } from '@/hooks/useDocumentMeta';

export const HomePage: React.FC = () => {
  useDocumentMeta('/');

  return (
    <>
      <HeroSection />
      <ServiceMarquee />
      <ServicesSection />
      <AboutSection />
      <ApproachSection />
      <PortfolioSection />
      <TeamSection />
      <IndustriesAndWhySection />
      <FaqSection />
      <FinalCtaBanner />
      <ContactSection />
    </>
  );
};
