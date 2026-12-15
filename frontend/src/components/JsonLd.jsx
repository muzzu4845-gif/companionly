import { useEffect } from 'react';

/**
 * Injects route-specific structured data for search engines.
 * Passing a falsy `data` removes any server-injected node with the same id, so
 * a failed profile load cannot leave stale JSON-LD behind after navigation.
 */
export default function JsonLd({ id, data }) {
  useEffect(() => {
    const elementId = `jsonld-${id}`;
    const existing = document.getElementById(elementId);

    if (!data) {
      existing?.remove();
      return undefined;
    }

    const node = existing || document.createElement('script');
    if (!existing) {
      node.type = 'application/ld+json';
      node.id = elementId;
      document.head.appendChild(node);
    }
    node.textContent = JSON.stringify(data);
    return () => {
      node.remove();
    };
  }, [id, data]);

  return null;
}
