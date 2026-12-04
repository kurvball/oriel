import { useEffect, type RefObject } from 'react';

export function useRouteFocus(ref: RefObject<HTMLElement | null>, route: string, title: string): void {
  useEffect(() => {
    document.title = title;
    if (route === '') return;
    const heading = ref.current?.querySelector('h1');
    if (heading instanceof HTMLElement) {
      heading.tabIndex = -1;
      heading.focus();
    }
  }, [ref, route, title]);
}
