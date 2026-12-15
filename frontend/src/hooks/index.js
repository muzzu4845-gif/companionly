import { useEffect, useState } from 'react';

export const useDebounce = (value, delay = 400) => {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
};

const DEFAULT_TITLE = 'Companionly — Find Your Perfect Companion';
const DEFAULT_DESCRIPTION =
  'Companionly is a verified 18+ social companionship platform. Find companions in Mumbai, Bengaluru, Delhi and more for coffee, dinner, movies, events and city outings.';
const PRIVATE_PREFIXES = ['/dashboard', '/admin', '/verify-email', '/reset-password'];

const SITE_URL = (
  import.meta.env.VITE_SITE_URL ||
  (typeof window !== 'undefined' ? window.location.origin : '')
).replace(/\/+$/, '');

const upsertMeta = (attribute, key, content) => {
  let node = document.head.querySelector(`meta[${attribute}="${key}"]`);
  if (!node) {
    node = document.createElement('meta');
    node.setAttribute(attribute, key);
    document.head.appendChild(node);
  }
  node.setAttribute('content', content);
};

const upsertLink = (rel, href) => {
  let node = document.head.querySelector(`link[rel="${rel}"]`);
  if (!node) {
    node = document.createElement('link');
    node.setAttribute('rel', rel);
    document.head.appendChild(node);
  }
  node.setAttribute('href', href);
};

/**
 * Sets the page title plus the SEO/social metadata that otherwise stays stale
 * in a single-page app. Private routes are automatically marked noindex.
 */
export const useDocumentTitle = (title, options = {}) => {
  const settings = typeof options === 'string' ? { description: options } : options || {};
  const { description = DEFAULT_DESCRIPTION, noindex } = settings;
  const pathname = typeof window !== 'undefined' ? window.location.pathname : '/';
  const canonical = `${SITE_URL}${pathname}`;
  const fullTitle = title ? `${title} · Companionly` : DEFAULT_TITLE;
  const privateRoute = PRIVATE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  const shouldNoindex = noindex ?? privateRoute;

  useEffect(() => {
    document.title = fullTitle;
    upsertMeta('name', 'description', description);
    upsertMeta('name', 'robots', shouldNoindex ? 'noindex, nofollow' : 'index, follow');
    upsertMeta('property', 'og:title', fullTitle);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:type', 'website');
    upsertMeta('property', 'og:site_name', 'Companionly');
    upsertMeta('property', 'og:url', canonical);
    upsertMeta('property', 'og:image', `${SITE_URL}/og-cover.png`);
    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', fullTitle);
    upsertMeta('name', 'twitter:description', description);
    upsertMeta('name', 'twitter:image', `${SITE_URL}/og-cover.png`);
    upsertLink('canonical', canonical);
  }, [fullTitle, description, canonical, shouldNoindex]);
};
