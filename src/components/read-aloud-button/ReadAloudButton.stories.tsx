import { HostProvider, type Speech } from '../../primitives/host.tsx';
import { ReadAloudButton, type ReadAloudButtonProps } from './ReadAloudButton.tsx';

const VOICE: Speech = {
  subscribe: () => () => undefined,
  available: () => true,
  speak: () => () => undefined,
};

const HOST = { speech: VOICE };

const QUIET = { speech: null };

export default {
  title: 'Oriel/ReadAloudButton',
  component: ReadAloudButton,
  args: { text: 'The plan has three phases. The first is ready for you to review.' },
  render: (args: Record<string, unknown>) => (
    <HostProvider host={HOST}>
      <ReadAloudButton {...(args as unknown as ReadAloudButtonProps)} />
    </HostProvider>
  ),
};

export const Ready = {};

export const Reading = {
  args: { reading: true },
};

export const WithWords = {
  args: { look: 'words' },
};

export const ReadingWithWords = {
  args: { look: 'words', reading: true },
};

export const NoVoice = {
  render: (args: Record<string, unknown>) => (
    <HostProvider host={QUIET}>
      <ReadAloudButton {...(args as unknown as ReadAloudButtonProps)} />
    </HostProvider>
  ),
};

export const NothingToRead = {
  args: { text: '' },
};
