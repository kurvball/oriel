import type { ComponentType } from 'react';
import { RecordingsScreen } from './screens/recordings/index.ts';
import { TokensScreen } from './screens/tokens/index.ts';

export interface ScreenEntry {
  name: string;
  slug: string;
  Screen: ComponentType;
}

export const SCREENS: ScreenEntry[] = [
  { name: 'Recordings', slug: 'recordings', Screen: RecordingsScreen },
  { name: 'Tokens', slug: 'tokens', Screen: TokensScreen },
];
