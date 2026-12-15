import { useEffect } from 'react';

/** Injects route-specific structured data for search engines. */
export default function JsonLd({ id, data }) {
  useEffect(() => {
    const elementId = `jsonld-${id}`;
    let node = document.getElementById(elementId);
    if (!node) {
      node = document.createElement('script');
      node.type = 'application/ld+json';
      node.id = elementId;
      document.head.appendChild(node);
    }
    node.textContent = JSON.stringify(data);
    return () => {
      node?.remove();
    };
  }, [id, data]);

  return null;
}
