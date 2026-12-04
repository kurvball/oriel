import { formatSize, type AttachmentKind } from '../../core/index.ts';
import { useHost } from '../../primitives/host.tsx';
import { CloseMark } from '../../primitives/icons.tsx';
import { OrielButton } from '../../primitives/OrielButton.tsx';
import { useWords } from '../../primitives/words.tsx';

export interface AttachmentChipWords {
  kinds: Record<AttachmentKind, string>;
  uploading: (percent: number) => string;
  failed: string;
  retry: string;
  remove: (name: string) => string;
}

export const ATTACHMENT_CHIP_WORDS: AttachmentChipWords = {
  kinds: { file: 'File', image: 'Image', text: 'Text' },
  uploading: (percent) => `Uploading, ${percent}%`,
  failed: 'Upload failed',
  retry: 'Try again',
  remove: (name) => `Remove ${name}`,
};

export interface AttachmentChipProps {
  name: string;
  kind?: AttachmentKind;
  size?: number;
  state?: 'ready' | 'uploading' | 'failed';
  progress?: number;
  src?: string;
  onRemove?: () => void;
  onRetry?: () => void;
  words?: Partial<AttachmentChipWords>;
}

export function AttachmentChip(props: AttachmentChipProps) {
  const { name, kind = 'file', size, state = 'ready', progress = 0, src, onRemove, onRetry, words } = props;
  const said = useWords('AttachmentChip', ATTACHMENT_CHIP_WORDS, words);
  const host = useHost();
  const percent = Math.round(Math.min(1, Math.max(0, progress)) * 100);
  const thumb = kind === 'image' && src && host.allowImage(src);
  return (
    <span data-slot="attachment-chip" data-kind={kind} data-state={state}>
      {thumb ? (
        <img data-slot="attachment-chip-thumb" src={src} alt="" />
      ) : (
        <span data-slot="attachment-chip-mark" aria-hidden="true" />
      )}
      <span data-slot="attachment-chip-kind">{said.kinds[kind]}</span>
      <span data-slot="attachment-chip-name">{name}</span>
      {size !== undefined && <span data-slot="attachment-chip-size">{formatSize(size)}</span>}
      {state === 'uploading' && (
        <progress
          data-slot="attachment-chip-progress"
          value={percent}
          max={100}
          aria-label={said.uploading(percent)}
        />
      )}
      {state === 'failed' && <span data-slot="attachment-chip-failed">{said.failed}</span>}
      {state === 'failed' && onRetry && (
        <OrielButton slot="attachment-chip-retry" look="quiet" onClick={onRetry}>
          {said.retry}
        </OrielButton>
      )}
      {onRemove && (
        <OrielButton
          slot="attachment-chip-remove"
          look="quiet"
          aria-label={said.remove(name)}
          onClick={onRemove}
        >
          <CloseMark />
        </OrielButton>
      )}
    </span>
  );
}
