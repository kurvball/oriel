import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { UsageMeter } from './UsageMeter.tsx';
import * as stories from './UsageMeter.stories.tsx';

describe('UsageMeter', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('is a meter named by its label, with its value in numbers and in words', () => {
    render(<UsageMeter value={0.424} label="The weekly window" />);
    const meter = screen.getByRole('meter', { name: 'The weekly window' });
    expect(meter.getAttribute('aria-valuenow')).toBe('42');
    expect(meter.getAttribute('aria-valuemin')).toBe('0');
    expect(meter.getAttribute('aria-valuemax')).toBe('100');
    expect(meter.getAttribute('aria-valuetext')).toBe('42% used');
    expect(meter.getAttribute('data-state')).toBe('under');
  });

  it('says its state in words as well as colour', () => {
    const { rerender } = render(<UsageMeter value={0.9} label="Week" state="near" />);
    const told = () => screen.getByRole('meter').getAttribute('aria-valuetext');
    expect(told()).toBe('90% used. Near the limit');
    rerender(<UsageMeter value={0.85} label="Week" state="stopped" />);
    expect(told()).toBe('85% used. Agents have stopped');
    rerender(<UsageMeter value={1} label="Week" state="full" />);
    expect(told()).toBe('100% used. Used up');
    rerender(<UsageMeter value={0.9} label="Week" state="near" valueText="90% of the agents’ share" />);
    expect(told()).toBe('90% of the agents’ share');
  });

  it('takes its words from the app', () => {
    render(
      <UsageMeter
        value={0.9}
        label="Week"
        state="near"
        words={{
          used: (percent) => `${percent} in 100 used`,
          states: { near: 'Close to the limit', stopped: 'Stopped', full: 'All used' },
          told: (parts) => parts.join(', '),
        }}
      />,
    );
    expect(screen.getByRole('meter').getAttribute('aria-valuetext')).toBe(
      '90 in 100 used, Close to the limit',
    );
  });

  it('draws the share used and the mark in its gap, held between none and all', () => {
    const { container, rerender } = render(<UsageMeter value={0.6} label="Week" mark={0.85} state="near" />);
    const slot = (name: string) => container.querySelector(`[data-slot="${name}"]`);
    expect(slot('usage-meter-fill')?.getAttribute('width')).toBe('60');
    expect(slot('usage-meter-mark')?.getAttribute('x1')).toBe('85');
    expect(slot('usage-meter-gap')?.getAttribute('x1')).toBe('85');
    expect(screen.getByRole('meter').getAttribute('data-state')).toBe('near');
    rerender(<UsageMeter value={1.4} label="Week" mark={Number.NaN} />);
    expect(screen.getByRole('meter').getAttribute('aria-valuenow')).toBe('100');
    expect(slot('usage-meter-fill')?.getAttribute('width')).toBe('100');
    expect(slot('usage-meter-mark')).toBeNull();
    rerender(<UsageMeter value={Number.NaN} label="Week" />);
    expect(screen.getByRole('meter').getAttribute('aria-valuenow')).toBe('0');
    rerender(<UsageMeter value={-0.3} label="Week" />);
    expect(screen.getByRole('meter').getAttribute('aria-valuenow')).toBe('0');
  });

  it('leaves out a mark at none, at all, or beyond', () => {
    const { container, rerender } = render(<UsageMeter value={0.5} label="Week" mark={0} />);
    const marks = () =>
      container.querySelectorAll('[data-slot="usage-meter-mark"], [data-slot="usage-meter-gap"]');
    expect(marks()).toHaveLength(0);
    rerender(<UsageMeter value={0.5} label="Week" mark={1} />);
    expect(marks()).toHaveLength(0);
    rerender(<UsageMeter value={0.5} label="Week" mark={1.2} />);
    expect(marks()).toHaveLength(0);
    rerender(<UsageMeter value={0.5} label="Week" mark={-0.1} />);
    expect(marks()).toHaveLength(0);
    rerender(<UsageMeter value={0.5} label="Week" mark={0.5} />);
    expect(marks()).toHaveLength(2);
  });
});
