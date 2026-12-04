import type { ComponentType, ReactNode } from 'react';

export interface Story {
  name: string;
  slug: string;
  args: Record<string, unknown>;
  render?: (args: Record<string, unknown>) => ReactNode;
}

export interface Entry {
  name: string;
  slug: string;
  file: string;
  component: ComponentType<Record<string, unknown>>;
  stories: Story[];
}

interface Module {
  default: {
    title: string;
    component: ComponentType<Record<string, unknown>>;
    args?: Record<string, unknown>;
    render?: Story['render'];
  };
  [name: string]: unknown;
}

export const wordsOf = (name: string): string =>
  name.replace(
    /([a-z\d])([A-Z])/g,
    (_whole, before: string, after: string) => `${before} ${after.toLowerCase()}`,
  );

export const slugOf = (name: string): string => name.replace(/([a-z\d])([A-Z])/g, '$1-$2').toLowerCase();

export function entriesOf(modules: Record<string, unknown>): Entry[] {
  return Object.entries(modules)
    .map(([file, loaded]) => {
      const module = loaded as Module;
      const name = module.default.title.split('/').at(-1)!;
      const stories = Object.entries(module)
        .filter(([key]) => key !== 'default' && !key.startsWith('__'))
        .map(([key, value]) => {
          const story = (value ?? {}) as {
            name?: string;
            args?: Record<string, unknown>;
            render?: Story['render'];
          };
          return {
            name: story.name ?? wordsOf(key),
            slug: slugOf(key),
            args: { ...module.default.args, ...story.args },
            ...((story.render ?? module.default.render) && { render: story.render ?? module.default.render }),
          };
        });
      return { name, slug: slugOf(name), file, component: module.default.component, stories };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

export const ENTRIES: Entry[] = entriesOf(
  import.meta.glob('../src/components/*/*.stories.tsx', { eager: true }),
);
