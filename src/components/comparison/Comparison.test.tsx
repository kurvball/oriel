import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { Comparison } from './Comparison.tsx';
import * as stories from './Comparison.stories.tsx';

const shot = (src: string, height = 400) => ({ src, alt: `The page at ${src}`, width: 640, height });

describe('Comparison', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('shows the sides side by side, then on one stage when a mode is chosen', () => {
    const onModeChange = vi.fn();
    const { container } = render(
      <Comparison base={shot('/base.png')} head={shot('/head.png')} onModeChange={onModeChange} />,
    );
    expect(screen.getAllByRole('radio').map((each) => each.parentElement?.textContent)).toEqual([
      'Side by side',
      'Slider',
      'Overlay',
    ]);
    expect(screen.getAllByRole('img').map((each) => each.getAttribute('alt'))).toEqual([
      'The page at /base.png',
      'The page at /head.png',
    ]);
    fireEvent.click(screen.getByRole('radio', { name: 'Slider' }));
    expect(onModeChange).toHaveBeenCalledWith('slider');
    expect(container.querySelector('[data-slot="comparison"]')?.getAttribute('data-mode')).toBe('slider');
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe(
      'Base, The page at /base.png; head, The page at /head.png',
    );
    fireEvent.change(screen.getByRole('slider', { name: 'Where the base gives way to the head' }), {
      target: { value: '25' },
    });
    const layers = container.querySelectorAll('svg[data-slot="comparison-layer"]');
    expect(layers[0]?.getAttribute('width')).toBe('160');
    expect(layers[1]?.getAttribute('viewBox')).toBe('160 0 480 400');
  });

  it('fades the head over the base in overlay', () => {
    const onFadeChange = vi.fn();
    const { container } = render(
      <Comparison
        base={shot('/base.png')}
        head={shot('/head.png')}
        mode="overlay"
        onFadeChange={onFadeChange}
      />,
    );
    fireEvent.change(screen.getByRole('slider', { name: 'Head’s opacity' }), { target: { value: '80' } });
    expect(onFadeChange).toHaveBeenCalledWith(80);
    expect(container.querySelector('g[data-side="head"]')?.getAttribute('opacity')).toBe('0.8');
  });

  it('covers both sizes on the stage, and says they differ', () => {
    const { container } = render(
      <Comparison base={shot('/base.png')} head={shot('/head.png', 480)} defaultMode="slider" />,
    );
    expect(container.querySelector('[data-slot="comparison"]')?.getAttribute('data-sizes')).toBe('differ');
    expect(screen.getByText('Sizes differ: the base is 640 × 400, the head 640 × 480.')).toBeTruthy();
    expect(container.querySelector('svg[data-slot="comparison-picture"]')?.getAttribute('viewBox')).toBe(
      '0 0 640 480',
    );
  });

  it('keeps a missing or live side to side by side, and says why', () => {
    const { container } = render(<Comparison base={null} head={shot('/head.png')} mode="slider" />);
    expect(container.querySelector('[data-slot="comparison"]')?.getAttribute('data-mode')).toBe(
      'side-by-side',
    );
    expect(container.querySelector('[data-slot="comparison"]')?.getAttribute('data-missing')).toBe('base');
    expect(screen.getByText('Not on the base')).toBeTruthy();
    expect((screen.getByRole('radio', { name: 'Slider' }) as HTMLInputElement).disabled).toBe(true);
    expect(screen.getByRole('group', { name: 'Compare as' }).getAttribute('aria-describedby')).toBe(
      screen.getByText('Slider and overlay need a screenshot on both sides.').id,
    );
    const live = render(
      <Comparison
        base={{ node: <p>Base canvas</p>, label: 'The base, live' }}
        head={{ node: <p>Head canvas</p>, label: 'The head, live' }}
      />,
    );
    expect(live.getByRole('group', { name: 'The head, live' }).textContent).toBe('Head canvas');
  });
});
