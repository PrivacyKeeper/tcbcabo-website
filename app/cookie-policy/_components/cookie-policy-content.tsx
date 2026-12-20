'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';

const sections: { title: string; body: ReactNode }[] = [
  {
    title: '1. What Are Cookies?',
    body: (
      <>
        <p>
          Cookies are small text files that a website stores in your browser. Websites can also use similar browser
          storage, such as &ldquo;local storage,&rdquo; to remember small pieces of information on your device. In this
          policy, &ldquo;cookies&rdquo; covers both.
        </p>
      </>
    ),
  },
  {
    title: '2. Cookies We Use',
    body: (
      <>
        <p className="mb-3">
          We only use <strong className="text-foreground">strictly necessary</strong> cookies and storage that the site
          needs to work. We do not use advertising cookies, and we do not use analytics or tracking cookies.
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="text-foreground">Sign-in security cookies</strong> (names beginning with{' '}
            <code className="break-all font-mono text-xs">next-auth</code>, such as{' '}
            <code className="break-all font-mono text-xs">__Host-next-auth.csrf-token</code> and{' '}
            <code className="break-all font-mono text-xs">__Secure-next-auth.callback-url</code>): set by the login
            system that powers Captain Login. They protect forms against forged requests and remember where to return
            after signing in. Session cookies (
            <code className="break-all font-mono text-xs">next-auth.session-token</code>) are only set if a crew member
            signs in. These are session cookies that are removed when you close your browser, unless you are signed in.
          </li>
          <li>
            <strong className="text-foreground">Sign-in status message</strong> (local storage key{' '}
            <code className="break-all font-mono text-xs">nextauth.message</code>): used by the same login system to keep
            sign-in status in sync between open tabs. It contains no personal information.
          </li>
          <li>
            <strong className="text-foreground">Cookie notice preference</strong> (local storage key{' '}
            <code className="break-all font-mono text-xs">tcb-cookie-notice-dismissed</code>): remembers that you closed
            the cookie notice so we don&apos;t show it again.
          </li>
        </ul>
      </>
    ),
  },
  {
    title: '3. Third-Party Services',
    body: (
      <>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="text-foreground">Stripe</strong>: when you pay for a charter by card, you are sent to
            Stripe&apos;s secure checkout page. Stripe may set its own cookies on its site for payment processing and fraud
            prevention, under Stripe&apos;s own privacy and cookie policies.
          </li>
          <li>
            <strong className="text-foreground">Clip</strong>: Cash Flow charters may be paid through a Clip payment
            link. If you are sent to Clip, Clip&apos;s own policies apply on its site.
          </li>
          <li>
            <strong className="text-foreground">Abacus.AI</strong>: the site loads a supporting script from
            apps.abacus.ai, the platform the website is built with.
          </li>
          <li>
            <strong className="text-foreground">Google Maps</strong>: our location is shown as a link to Google Maps.
            Nothing from Google loads until you click that link, and Google&apos;s policies apply on its site.
          </li>
        </ul>
      </>
    ),
  },
  {
    title: '4. How to Control or Delete Cookies',
    body: (
      <>
        <p className="mb-3">
          You can view, block, or delete cookies and site data at any time in your browser settings:
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li><strong className="text-foreground">Chrome:</strong> Settings &rarr; Privacy and security &rarr; Third-party cookies / Site data</li>
          <li><strong className="text-foreground">Safari (Mac):</strong> Settings &rarr; Privacy &rarr; Manage Website Data</li>
          <li><strong className="text-foreground">Safari (iPhone/iPad):</strong> Settings &rarr; Safari &rarr; Advanced &rarr; Website Data</li>
          <li><strong className="text-foreground">Firefox:</strong> Settings &rarr; Privacy &amp; Security &rarr; Cookies and Site Data</li>
          <li><strong className="text-foreground">Edge:</strong> Settings &rarr; Cookies and site permissions</li>
        </ul>
        <p className="mt-3">
          Clearing site data also removes the cookie notice preference, so the notice will appear again. Blocking
          necessary cookies may stop Captain Login from working, but you can still browse the site and request a booking.
        </p>
      </>
    ),
  },
  {
    title: '5. Changes to This Policy',
    body: (
      <p>
        If the cookies we use change, we will update this page and the &ldquo;Last updated&rdquo; date above.
      </p>
    ),
  },
  {
    title: '6. Contact Us',
    body: (
      <p>
        TCB LLC &mdash; Striped World Charters, Cabo San Lucas B.C.S., México.
        <br />
        Email:{' '}
        <a href="mailto:info@stripedworldcharters.com" className="break-all text-primary hover:underline">
          info@stripedworldcharters.com
        </a>
        <br />
        Phone:{' '}
        <a href="tel:+526241225441" className="text-primary hover:underline">
          +52 624 122 5441
        </a>
      </p>
    ),
  },
];

export function CookiePolicyContent() {
  return (
    <div className="max-w-[900px] mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <Link href="/" className="inline-flex items-center gap-2 text-muted-foreground hover:text-primary text-sm mb-8 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back to Home
      </Link>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight mb-3">
          Cookie <span className="text-gold-gradient">Policy</span>
        </h1>
        <p className="text-muted-foreground mb-2">Last updated: December 20, 2026 | Striped World Charters — Cabo San Lucas, Mexico</p>
        <p className="text-muted-foreground text-sm mb-10">
          This policy explains which cookies and similar browser storage the Striped World Charters website uses and how
          you can control them. See also our{' '}
          <Link href="/policies/privacy" className="text-primary hover:underline">Privacy Policy</Link>.
        </p>

        <div className="space-y-6">
          {sections.map((section, i) => (
            <motion.div
              key={section.title}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: i * 0.05 }}
              className="bg-card border border-border/30 rounded-lg p-5 sm:p-6"
            >
              <h2 className="font-display text-lg sm:text-xl font-semibold mb-3 text-foreground">{section.title}</h2>
              <div className="text-sm sm:text-base text-muted-foreground leading-relaxed">{section.body}</div>
            </motion.div>
          ))}
        </div>

        <div className="mt-10 p-5 bg-muted/30 rounded-lg border border-border/20 text-center">
          <p className="text-muted-foreground text-sm">
            Cookie questions? Contact us at{' '}
            <a href="mailto:info@stripedworldcharters.com" className="text-primary hover:underline">
              info@stripedworldcharters.com
            </a>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
