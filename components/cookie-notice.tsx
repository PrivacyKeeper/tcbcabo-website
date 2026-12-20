'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

const STORAGE_KEY = 'tcb-cookie-notice-dismissed';

export function CookieNotice() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (!window.localStorage.getItem(STORAGE_KEY)) setVisible(true);
    } catch {
      setVisible(true);
    }
  }, []);

  if (!visible) return null;

  const dismiss = () => {
    try {
      window.localStorage.setItem(STORAGE_KEY, '1');
    } catch {}
    setVisible(false);
  };

  return (
    <div
      role="region"
      aria-label="Cookie notice"
      data-cookie-notice
      className="fixed inset-x-2 top-[72px] z-40 mx-auto max-w-xl rounded-lg border border-border/50 bg-background/95 p-3 shadow-lg backdrop-blur-xl sm:top-[88px] lg:inset-x-auto lg:top-auto lg:bottom-4 lg:right-4 lg:mx-0 lg:w-96"
    >
      <div className="flex items-center gap-3">
        <p className="min-w-0 flex-1 text-xs leading-snug text-muted-foreground">
          This site uses cookies only to make it work.{' '}
          <Link href="/cookie-policy" className="text-primary underline-offset-2 hover:underline">
            Cookie Policy
          </Link>
        </p>
        <button
          type="button"
          onClick={dismiss}
          className="shrink-0 rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90"
        >
          OK
        </button>
      </div>
    </div>
  );
}
