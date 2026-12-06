import { ReviewRounds } from './ReviewRounds.tsx';

export default {
  title: 'Oriel/ReviewRounds',
  component: ReviewRounds,
  args: {
    title: 'Saved searches in the side list',
    limit: 3,
    rounds: [
      { outcome: 'back', said: 'The list lost its order on reload: keep the newest first.' },
      { outcome: 'passed', said: 'Newest first, after a reload too.' },
    ],
  },
};

export const Passed = {};

export const UnderWay = {
  args: { rounds: [{ outcome: 'now', said: 'Building it now, on its own branch.' }] },
};

export const OutOfRounds = {
  args: {
    rounds: [
      { outcome: 'back', said: 'Renaming drops the search’s filters.' },
      { outcome: 'back', said: 'Still drops them: the filters belong to another item.' },
      { outcome: 'stopped', said: 'Out of rounds. It can’t pass until the filters move first.' },
    ],
  },
};

export const WithoutWords = {
  args: { rounds: [{ outcome: 'back' }, { outcome: 'passed' }] },
};

export const NoneYet = {
  args: { rounds: [], limit: undefined },
};
