import { useEffect } from 'react';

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
