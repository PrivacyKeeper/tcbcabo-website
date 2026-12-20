import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { CookiePolicyContent } from './_components/cookie-policy-content';

export const metadata: Metadata = {
  title: 'Cookie Policy | Striped World Charters',
  description: 'Learn which cookies and similar browser storage the Striped World Charters website uses, and how to control or delete them.',
};

export default function CookiePolicyPage() {
  return (
    <>
      <SiteHeader />
      <main className="pt-20">
        <CookiePolicyContent />
      </main>
      <SiteFooter />
    </>
  );
}
