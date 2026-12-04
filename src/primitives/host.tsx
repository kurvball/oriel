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
const BASE = 'https://oriel.invalid/';

function tidy(value: string): string {
  const joined = value.split('\t').join('').split('\n').join('').split('\r').join('');
  let start = 0;
  let end = joined.length;
  while (start < end && joined.charCodeAt(start) <= 0x20) start += 1;
  while (end > start && joined.charCodeAt(end - 1) <= 0x20) end -= 1;
  return joined.slice(start, end);
}

function parsed(value: string): URL | null {
  try {
    return new URL(value, BASE);
  } catch {
    return null;
  }
}

export function safeHref(href: string): string | null {
  const cleaned = tidy(href);
  if (cleaned === '') return null;
  const url = parsed(cleaned);
  if (!url) return null;
  if (url.origin === new URL(BASE).origin && !/^[\\/]{2}/.test(cleaned)) return cleaned;
  return SAFE_SCHEMES.has(url.protocol) ? url.href : null;
}

export function isAway(href: string): boolean {
  return /^(https?|mailto):/i.test(href);
}

export function sameOrigin(src: string): boolean {
  const cleaned = tidy(src);
  if (cleaned === '' || /^[a-z][a-z\d+.-]*:/i.test(cleaned)) return false;
  const url = parsed(cleaned);
  return url !== null && url.origin === new URL(BASE).origin && url.protocol === 'https:';
}

export const webHost: Host = {
  openLink: null,
  openFile: null,
  revealPath: null,
  copy: async (text) => {
    const clipboard = globalThis.navigator?.clipboard;
    if (!clipboard) throw new Error('No clipboard here: give the host a copy function.');
    await clipboard.writeText(text);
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
