'use client';
import { useEffect } from 'react';
// Bug 1: opening a resource lands at the top; Back (popstate) keeps
// the browser's list scroll restoration.
export default function ScrollToTop() {
  useEffect(() => {
    const nav = performance.getEntriesByType?.('navigation')?.[0];
    if (nav?.type !== 'back_forward') window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);
  return null;
}
