import { ago, NOW } from '../../../test/fixtures/stories.ts';
import { Elapsed } from './Elapsed.tsx';

export default { title: 'Oriel/Elapsed', component: Elapsed, args: { from: ago(12), now: NOW } };

export const Seconds = {};

export const Minutes = { args: { from: ago(63) } };

export const Hours = { args: { from: ago(3 * 3600 + 120) } };

export const Finished = {
  args: { from: ago(63), to: ago(0), words: { finished: (time: string) => `took ${time}` } },
};
