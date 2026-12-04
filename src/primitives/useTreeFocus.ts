import { useCallback, useRef, useState, type KeyboardEvent } from 'react';

export interface TreeItem {
  id: string;
  parent?: string;
}

export interface TreeFocus {
  active: string | undefined;
  refFor: (id: string) => (element: HTMLElement | null) => void;
  onKeyDown: (event: KeyboardEvent) => void;
  onFocus: (id: string) => void;
}

export function useTreeFocus(items: TreeItem[], onChoose?: (id: string) => void): TreeFocus {
  const elements = useRef(new Map<string, HTMLElement>());
  const [chosen, setChosen] = useState<string | undefined>(undefined);
  const active = chosen !== undefined && items.some((item) => item.id === chosen) ? chosen : items[0]?.id;
  const go = useCallback((id: string | undefined) => {
    if (id === undefined) return;
    setChosen(id);
    elements.current.get(id)?.focus();
  }, []);
  const onKeyDown = useCallback(
    (event: KeyboardEvent) => {
      const at = items.findIndex((item) => item.id === active);
      if (at === -1) return;
      const here = items[at]!;
      const moves: Record<string, () => string | undefined> = {
        ArrowDown: () => items[at + 1]?.id,
        ArrowUp: () => items[at - 1]?.id,
        Home: () => items[0]?.id,
        End: () => items.at(-1)?.id,
        ArrowRight: () => items.find((item) => item.parent === here.id)?.id,
        ArrowLeft: () => here.parent,
      };
      const move = moves[event.key];
      if (move) {
        event.preventDefault();
        go(move());
      } else if ((event.key === 'Enter' || event.key === ' ') && onChoose) {
        event.preventDefault();
        onChoose(here.id);
      }
    },
    [items, active, go, onChoose],
  );
  const refFor = useCallback(
    (id: string) => (element: HTMLElement | null) => {
      if (element) elements.current.set(id, element);
      else elements.current.delete(id);
    },
    [],
  );
  return { active, refFor, onKeyDown, onFocus: setChosen };
}
