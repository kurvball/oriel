import { cleanup, render } from '@testing-library/react';
import axe from 'axe-core';
import type { ComponentType, ReactNode } from 'react';
import { renderToString } from 'react-dom/server';
import { expect } from 'vitest';

export interface StoryModule {
  default: {
    title: string;
    component: ComponentType<Record<string, unknown>>;
    args?: Record<string, unknown>;
    render?: (args: Record<string, unknown>) => ReactNode;
  };
  [name: string]: unknown;
}

interface Story {
  args?: Record<string, unknown>;
  render?: (args: Record<string, unknown>) => ReactNode;
}

export function storiesOf(module: StoryModule): [string, Story][] {
  return Object.entries(module).filter(([name]) => name !== 'default' && !name.startsWith('__')) as [
    string,
    Story,
  ][];
}

function elementOf(module: StoryModule, story: Story): ReactNode {
  const args = { ...module.default.args, ...story.args };
  const Component = module.default.component;
  const draw = story.render ?? module.default.render;
  return <>{draw ? draw(args) : <Component {...args} />}</>;
}

export function renderStory(module: StoryModule, story: Story) {
  return render(elementOf(module, story));
}

const RULES = { 'color-contrast': { enabled: false }, region: { enabled: false } };

export async function checkStories(module: StoryModule): Promise<void> {
  for (const [name, story] of storiesOf(module)) {
    expect(
      renderToString(elementOf(module, story)),
      `${name} renders an inline style on the server`,
    ).not.toMatch(/\sstyle="/);
    const { container } = renderStory(module, story);
    const result = await axe.run(container, { rules: RULES });
    const found = result.violations.map(
      (violation) => `${name}: ${violation.id} (${violation.nodes.length})`,
    );
    expect(found).toEqual([]);
    expect(container.querySelectorAll('button[disabled]').length, `${name} renders a disabled button`).toBe(
      0,
    );
    cleanup();
  }
}
