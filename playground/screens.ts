import type { ComponentType } from 'react';
import { CodePagesScreen } from './screens/code-pages/index.ts';
import { ConversationScreen } from './screens/conversation/index.ts';
import { InboxScreen } from './screens/inbox/index.ts';
import { RecordingsScreen } from './screens/recordings/index.ts';
import { SidePaneScreen } from './screens/side-pane/index.ts';
import { TokensScreen } from './screens/tokens/index.ts';

export interface ScreenEntry {
  name: string;
  slug: string;
  Screen: ComponentType;
}

export const SCREENS: ScreenEntry[] = [
  { name: 'Conversation', slug: 'conversation', Screen: ConversationScreen },
  { name: 'Inbox', slug: 'inbox', Screen: InboxScreen },
  { name: 'Side pane', slug: 'side-pane', Screen: SidePaneScreen },
  { name: 'Code pages', slug: 'code-pages', Screen: CodePagesScreen },
  { name: 'Recordings', slug: 'recordings', Screen: RecordingsScreen },
  { name: 'Tokens', slug: 'tokens', Screen: TokensScreen },
];
