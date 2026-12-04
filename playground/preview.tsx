import type { ReactNode } from 'react';
import { HostProvider } from '../src/primitives/host.tsx';
import './preview.css';

export const decorators = [
  (Story: () => unknown) => (
    <HostProvider>
      <main className="oriel-preview">{Story() as ReactNode}</main>
    </HostProvider>
  ),
];

export const parameters = { layout: 'padded' };
