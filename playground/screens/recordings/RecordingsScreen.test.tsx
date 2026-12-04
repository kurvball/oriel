import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RecordingsScreen } from './RecordingsScreen.tsx';

describe('RecordingsScreen', () => {
  it('replays a recording at the moment the slider picks', () => {
    render(<RecordingsScreen />);
    fireEvent.change(screen.getByLabelText('Recording'), { target: { value: 'forked' } });
    expect(screen.getByText('Read the card checkout: done, joins with quorum “all”')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Moment'), { target: { value: '0' } });
    expect(screen.queryByText(/Read the card checkout/)).toBeNull();
    expect(screen.getByRole('slider').getAttribute('aria-valuetext')).toBe('0s in');
  });
});
