import {
  createContext,
  useContext,
  useMemo,
  type ButtonHTMLAttributes,
  type ComponentType,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
} from 'react';
import { browserSpeech } from './speech.ts';

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { 'data-slot'?: string };

export type TriggerProps = HTMLAttributes<HTMLElement> & { 'data-slot'?: string };

export type TipLook = 'label' | 'note';

export interface TipProps {
  content: ReactNode;
  children: ReactElement<TriggerProps>;
  look: TipLook;
  side: 'top' | 'bottom' | 'inline-end';
}

export interface CardProps {
  content: ReactNode;
  children: ReactElement<TriggerProps>;
  side: 'inline-end' | 'bottom';
}

export interface MenuItem {
  id: string;
  label: string;
  icon?: ReactNode;
  keys?: string;
  unavailable?: string;
  onSelect: () => void;
}

export interface MenuGroup {
  label?: string;
  items: MenuItem[];
}

export interface MenuProps {
  trigger: ReactElement<ButtonProps>;
  groups: MenuGroup[];
  align: 'start' | 'end';
  side: 'top' | 'bottom';
}

export interface MarkdownLink {
  href: string;
  title?: string;
  children: ReactNode;
}

export type DrawLink = (link: MarkdownLink) => ReactNode | undefined;

export interface Highlighted {
  lines: { text: string; token?: string }[][];
}

export type Highlighter = (code: string, language: string) => Highlighted | Promise<Highlighted>;

export interface SpeakOptions {
  lang?: string;
  done: () => void;
}

export interface Speech {
  subscribe: (change: () => void) => () => void;
  available: (lang?: string) => boolean;
  speak: (text: string, options: SpeakOptions) => () => void;
}

export interface Host {
  openLink: ((href: string) => void) | null;
  openFile: ((path: string, line?: number) => void) | null;
  revealPath: ((path: string) => void) | null;
  copy: (text: string) => Promise<void>;
  allowImage: (src: string) => boolean;
  drawLink: DrawLink | null;
  portal: HTMLElement | null;
  Button: ComponentType<ButtonProps> | 'button';
  highlighter: Highlighter | null;
  Tip: ComponentType<TipProps> | null;
  Card: ComponentType<CardProps> | null;
  Menu: ComponentType<MenuProps> | null;
  speech: Speech | null;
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
  return /^https?:/i.test(href);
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
  drawLink: null,
  portal: null,
  Button: 'button',
  highlighter: null,
  Tip: null,
  Card: null,
  Menu: null,
  speech: browserSpeech,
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
