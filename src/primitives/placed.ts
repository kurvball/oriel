type Property = 'left' | 'top' | 'width' | 'height' | 'transform' | 'background-size' | 'background-position';

export type Placement = Partial<Record<Property | `--oriel-${string}`, string>>;

export const placed =
  (placement: Placement) =>
  (element: HTMLElement | null): void => {
    if (!element) return;
    for (const [name, value] of Object.entries(placement)) element.style.setProperty(name, value ?? '');
  };
