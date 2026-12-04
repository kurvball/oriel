import {
  createContext,
  useContext,
  useMemo,
  type ButtonHTMLAttributes,
  type ComponentType,
  type ReactNode,
} from 'react';

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { 'data-slot'?: string };

export interface Highlighted {
  lines: { text: string; token?: string }[][];
}

export type Highlighter = (code: string, language: string) => Highlighted | Promise<Highlighted>;

export interface Host {
  openLink: ((href: string) => void) | null;
  openFile: ((path: string, line?: number) => void) | null;
  revealPath: ((path: string) => void) | null;
  copy: (text: string) => Promise<void>;
  allowImage: (src: string) => boolean;
  portal: HTMLElement | null;
  Button: ComponentType<ButtonProps> | 'button';
  highlighter: Highlighter | null;
}

const SAFE_SCHEMES = new Set(['http:', 'https:', 'mailto:']);

export function safeHref(href: string): string | null {
  const trimmed = href.trim();
  if (trimmed === '') return null;
  if (
    trimmed.startsWith('#') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('./') ||
    trimmed.startsWith('../')
  ) {
    return trimmed;
  }
  const scheme = /^([a-z][a-z\d+.-]*):/i.exec(trimmed)?.[1];
  if (!scheme) return trimmed;
  return SAFE_SCHEMES.has(`${scheme.toLowerCase()}:`) ? trimmed : null;
}

export function sameOrigin(src: string): boolean {
  const trimmed = src.trim();
  if (/^(data|blob|javascript):/i.test(trimmed)) return false;
  if (/^[a-z][a-z\d+.-]*:/i.test(trimmed) || trimmed.startsWith('//')) return false;
  return trimmed !== '';
}

export const webHost: Host = {
  openLink: null,
  openFile: null,
  revealPath: null,
  copy: async (text) => {
    await globalThis.navigator?.clipboard?.writeText(text);
  },
  allowImage: sameOrigin,
  portal: null,
  Button: 'button',
  highlighter: null,
};

const HostContext = createContext<Host>(webHost);

export interface HostProviderProps {
  host?: Partial<Host>;
  children?: ReactNode;
}

export function HostProvider({ host, children }: HostProviderProps) {
  const outer = useContext(HostContext);
  const value = useMemo(() => ({ ...outer, ...host }), [outer, host]);
  return <HostContext.Provider value={value}>{children}</HostContext.Provider>;
}

export const useHost = (): Host => useContext(HostContext);
