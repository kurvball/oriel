import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DOC } from '../../../test/fixtures/stories.ts';
import { checkStories, type StoryModule } from '../../../test/stories.tsx';
import { DocSection } from './DocSection.tsx';
import * as stories from './DocSection.stories.tsx';

describe('DocSection', () => {
  it('passes axe and the gate rule in every story', async () => {
    await checkStories(stories as unknown as StoryModule);
  });

  it('says it changed, and shows what changed on request', () => {
    render(<DocSection section={DOC.sections[0]!} />);
    expect(screen.getByRole('region', { name: "What's new" })).toBeTruthy();
    expect(screen.getByText('Changed')).toBeTruthy();
    const toggle = screen.getByRole('button', { name: 'Show what changed' });
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('group', { name: 'What changed' }).querySelector('ins')?.textContent).toBe(
      'Added: checkout, up to 200 characters.',
    );
  });
});
