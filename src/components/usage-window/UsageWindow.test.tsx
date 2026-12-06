import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { stateOfUsage, UsageWindow } from './UsageWindow.tsx';
import * as stories from './UsageWindow.stories.tsx';

describe('UsageWindow', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('says how much is used, when it resets, and where agents stop', () => {
    const { container } = render(
      <UsageWindow name="The weekly window" used={0.31} stop={0.85} resets="Resets Monday at 9:00" />,
    );
    expect(container.querySelector('[data-slot="usage-window"]')?.textContent).toBe(
      'The weekly window 31% used Resets Monday at 9:00 · Agents stop at 85% · 15% kept for you',
    );
    const meter = screen.getByRole('meter', { name: 'The weekly window' });
    expect(meter.getAttribute('aria-valuetext')).toBe('31% used');
    expect(container.querySelector('[data-slot="usage-meter-mark"]')?.getAttribute('x1')).toBe('85');
    expect(container.querySelector('[data-slot="usage-window-state"]')).toBeNull();
  });

  it('keeps its words readable, and the meter reads only the amount', () => {
    const { container } = render(<UsageWindow name="The weekly window" used={0.88} />);
    expect(container.querySelector('[aria-hidden="true"]:not(svg)')).toBeNull();
    expect(screen.getByText('Near the limit')).toBeTruthy();
    expect(screen.getAllByRole('meter')).toHaveLength(1);
    expect(screen.getByRole('meter').getAttribute('aria-valuetext')).toBe('88% used');
  });

  it('says in words when it is near the limit, when agents have stopped, and when it is used up', () => {
    const { container, rerender } = render(<UsageWindow name="The 5-hour window" used={0.88} />);
    const box = () => container.querySelector('[data-slot="usage-window"]');
    const told = () => screen.getByRole('meter').getAttribute('aria-valuetext');
    expect(box()?.getAttribute('data-state')).toBe('near');
    expect(screen.getByText('Near the limit')).toBeTruthy();
    expect(told()).toBe('88% used');
    rerender(<UsageWindow name="The weekly window" used={0.86} stop={0.85} />);
    expect(box()?.getAttribute('data-state')).toBe('stopped');
    expect(screen.getByText('Agents have stopped')).toBeTruthy();
    expect(told()).toBe('86% used');
    rerender(<UsageWindow name="The 5-hour window" used={1} />);
    expect(box()?.getAttribute('data-state')).toBe('full');
    expect(told()).toBe('100% used');
    expect(screen.getByText('Used up')).toBeTruthy();
  });

  it('works out the state from the share used, where agents stop and how near counts', () => {
    expect(stateOfUsage(0.5)).toBe('under');
    expect(stateOfUsage(0.85)).toBe('near');
    expect(stateOfUsage(0.73, 0.85)).toBe('near');
    expect(stateOfUsage(0.7, 0.85)).toBe('under');
    expect(stateOfUsage(0.85, 0.85)).toBe('stopped');
    expect(stateOfUsage(0.6, undefined, 0.5)).toBe('near');
    expect(stateOfUsage(1.2, 0.85)).toBe('full');
  });

  it('works out the state from the percents it shows', () => {
    expect(stateOfUsage(0.996)).toBe('full');
    expect(stateOfUsage(0.846, 0.85)).toBe('stopped');
    expect(stateOfUsage(42)).toBe('full');
    expect(stateOfUsage(0.9, 0.996)).toBe('near');
    expect(stateOfUsage(0.2, 0.004)).toBe('under');
    render(<UsageWindow name="Week" used={0.996} stop={0.85} />);
    expect(screen.getByRole('meter').getAttribute('aria-valuetext')).toBe('100% used');
    expect(screen.getByText('Used up')).toBeTruthy();
  });

  it('counts a near it can’t use as 0.85', () => {
    expect(stateOfUsage(0.86, undefined, 0)).toBe('near');
    expect(stateOfUsage(0.5, undefined, 0)).toBe('under');
    expect(stateOfUsage(0.5, undefined, -1)).toBe('under');
    expect(stateOfUsage(0.9, undefined, 1.5)).toBe('near');
    expect(stateOfUsage(0.5, undefined, Number.NaN)).toBe('under');
    expect(stateOfUsage(0.99, undefined, 1)).toBe('under');
    expect(stateOfUsage(0, undefined, 0.004)).toBe('under');
    expect(stateOfUsage(0, 0.4, 0.01)).toBe('under');
    expect(stateOfUsage(0.01, undefined, 0.004)).toBe('near');
  });

  it('leaves out a stop that is all or none of the window, and a share it can’t read', () => {
    const { container, rerender } = render(<UsageWindow name="Week" used={0.2} stop={1} />);
    const says = () => container.querySelector('[data-slot="usage-window-says"]');
    expect(says()).toBeNull();
    expect(container.querySelector('[data-slot="usage-meter-mark"]')).toBeNull();
    rerender(<UsageWindow name="Week" used={Number.NaN} stop={0} />);
    expect(screen.getByText('0% used')).toBeTruthy();
    expect(container.querySelector('[data-slot="usage-meter-mark"]')).toBeNull();
    rerender(<UsageWindow name="Week" used={0.2} stop={-0.5} />);
    expect(says()).toBeNull();
    expect(stateOfUsage(0.2, 0)).toBe('under');
    expect(stateOfUsage(0.2, -0.5)).toBe('under');
    rerender(<UsageWindow name="Week" used={0.2} stop={0.996} />);
    expect(says()).toBeNull();
  });

  it('says where agents stop without a reset time', () => {
    const { container } = render(<UsageWindow name="Week" used={0.2} stop={0.9} />);
    expect(container.querySelector('[data-slot="usage-window-says"]')?.textContent).toBe(
      'Agents stop at 90% · 10% kept for you',
    );
  });

  it('takes its words from the app', () => {
    const { container } = render(
      <UsageWindow
        name="Week"
        used={0.88}
        stop={0.9}
        resets="Monday"
        words={{
          used: (percent) => `${percent} in 100 used`,
          states: { near: 'Close to the limit', stopped: 'Stopped', full: 'All used' },
          apart: ' / ',
        }}
      />,
    );
    expect(screen.getByRole('meter').getAttribute('aria-valuetext')).toBe('88 in 100 used');
    expect(container.querySelector('[data-slot="usage-window-says"]')?.textContent).toBe(
      'Monday / Agents stop at 90% / 10% kept for you',
    );
    expect(screen.getByText('Close to the limit')).toBeTruthy();
  });
});
