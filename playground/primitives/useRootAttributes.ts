import { useEffect } from 'react';

export function useRootAttributes(attributes: Record<string, string | null>): void {
  const text = JSON.stringify(attributes);
  useEffect(() => {
    const root = document.documentElement;
    const given = JSON.parse(text) as Record<string, string | null>;
    for (const [name, value] of Object.entries(given)) {
      if (value === null) root.removeAttribute(name);
      else root.setAttribute(name, value);
    }
  }, [text]);
}
