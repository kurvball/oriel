import { useId, type ReactNode } from 'react';
import { BackMark, ForwardMark, ReloadMark } from '../../primitives/icons.tsx';
import { OrielTip } from '../../primitives/popups.tsx';
import { useWords } from '../../primitives/words.tsx';

export type TryKind = 'flow' | 'call' | 'file' | 'piece';

export type TryMode = 'base' | 'head' | 'diff';

export interface TryFrameWords {
  mode: string;
  modes: Record<TryMode, string>;
  address: Record<TryKind, string>;
  back: string;
  forward: string;
  reload: string;
  loading: string;
}

export const TRY_FRAME_WORDS: TryFrameWords = {
  mode: 'Show',
  modes: { base: 'Base', head: 'Head', diff: 'What changed' },
  address: { flow: 'Address', call: 'Request', file: 'Command', piece: 'Component' },
  back: 'Back',
  forward: 'Forward',
  reload: 'Reload',
  loading: 'Loading',
};

export interface TryFrameProps {
  name: string;
  kind?: TryKind;
  mode: TryMode;
  modes?: TryMode[];
  onModeChange?: (mode: TryMode) => void;
  unavailable?: Partial<Record<TryMode, string>>;
  address?: string;
  onBack?: () => void;
  onForward?: () => void;
  onReload?: () => void;
  canGoBack?: boolean;
  canGoForward?: boolean;
  loading?: boolean;
  tools?: ReactNode;
  children?: ReactNode;
  words?: Partial<TryFrameWords>;
}

function Move({
  slot,
  label,
  can,
  onPress,
  children,
}: {
  slot: string;
  label: string;
  can: boolean;
  onPress: () => void;
  children: ReactNode;
}) {
  return (
    <OrielTip content={label}>
      <button
        type="button"
        data-slot={slot}
        aria-label={label}
        aria-disabled={can ? undefined : true}
        onClick={can ? onPress : undefined}
      >
        {children}
      </button>
    </OrielTip>
  );
}

export function TryFrame({
  name,
  kind = 'flow',
  mode,
  modes = ['base', 'head'],
  onModeChange,
  unavailable = {},
  address,
  onBack,
  onForward,
  onReload,
  canGoBack = true,
  canGoForward = true,
  loading = false,
  tools,
  children,
  words,
}: TryFrameProps) {
  const said = useWords('TryFrame', TRY_FRAME_WORDS, words);
  const id = useId();
  const why = modes.filter((each) => unavailable[each] !== undefined);
  return (
    <section data-slot="try-frame" data-kind={kind} data-mode={mode} aria-label={name}>
      <div data-slot="try-frame-bar">
        {(onBack || onForward || onReload) && (
          <span data-slot="try-frame-moves">
            {onBack && (
              <Move slot="try-frame-back" label={said.back} can={canGoBack} onPress={onBack}>
                <BackMark />
              </Move>
            )}
            {onForward && (
              <Move slot="try-frame-forward" label={said.forward} can={canGoForward} onPress={onForward}>
                <ForwardMark />
              </Move>
            )}
            {onReload && (
              <Move slot="try-frame-reload" label={said.reload} can={!loading} onPress={onReload}>
                <ReloadMark />
              </Move>
            )}
          </span>
        )}
        {modes.length > 1 && onModeChange && (
          <fieldset data-slot="try-frame-modes">
            <legend data-slot="try-frame-modes-label" data-oriel-hidden="">
              {said.mode}
            </legend>
            {modes.map((each) => (
              <label key={each} data-slot="try-frame-mode" data-mode={each}>
                <input
                  type="radio"
                  name={`${id}-mode`}
                  value={each}
                  checked={mode === each}
                  aria-disabled={unavailable[each] !== undefined || undefined}
                  aria-describedby={unavailable[each] !== undefined ? `${id}-${each}-why` : undefined}
                  onChange={() => {
                    if (unavailable[each] === undefined) onModeChange?.(each);
                  }}
                />
                {said.modes[each]}
              </label>
            ))}
          </fieldset>
        )}
        {address !== undefined && (
          <span data-slot="try-frame-address">
            <span data-slot="try-frame-address-label" data-oriel-hidden="">
              {said.address[kind]}
            </span>{' '}
            <code data-slot="try-frame-address-text">{address}</code>
          </span>
        )}
        {tools && <span data-slot="try-frame-tools">{tools}</span>}
      </div>
      {why.length > 0 && (
        <ul data-slot="try-frame-why">
          {why.map((each) => (
            <li key={each} id={`${id}-${each}-why`} data-oriel-reason="" data-mode={each}>
              {unavailable[each]}
            </li>
          ))}
        </ul>
      )}
      <p data-slot="try-frame-status" role="status" data-oriel-hidden="">
        {loading ? said.loading : ''}
      </p>
      <div data-slot="try-frame-view" aria-busy={loading || undefined}>
        {children}
      </div>
    </section>
  );
}
