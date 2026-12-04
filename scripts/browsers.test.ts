import { describe, expect, it } from 'vitest';
import { routes, storyRoutes } from './browsers.ts';

describe('the browser check', () => {
  it('finds each story by its file, as Rehearse reads it', () => {
    const source =
      "export default { title: 'Oriel/LiveLine' };\nexport const Working = {};\nexport const WithStop = {};\nexport const __hidden = {};";
    expect(storyRoutes(source, 'LiveLine.stories.tsx')).toEqual([
      { path: '#/c/live-line/working', name: 'LiveLine · Working' },
      { path: '#/c/live-line/with-stop', name: 'LiveLine · WithStop' },
    ]);
    expect(() => storyRoutes('export const A = {};', 'A.stories.tsx')).toThrow('has no literal title');
  });

  it('walks every story and every screen of the playground', () => {
    const all = routes().map((route) => route.path);
    expect(all).toContain('#/c/live-line/waiting');
    expect(all).toContain('#/s/tokens');
    expect(all).toContain('#/s/recordings');
  });
});
