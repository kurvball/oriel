import { useWords } from '../../primitives/words.tsx';

export interface FilePathWords {
  label: string;
}

export const FILE_PATH_WORDS: FilePathWords = {
  label: 'Where this file sits',
};

export interface FilePathProps {
  path: string;
  root?: string;
  onFolder?: (folder: string) => void;
  words?: Partial<FilePathWords>;
}

export function FilePath({ path, root, onFolder, words }: FilePathProps) {
  const said = useWords('FilePath', FILE_PATH_WORDS, words);
  const parts = path.split('/').filter((part) => part !== '');
  const steps = [
    ...(root === undefined ? [] : [{ label: root, folder: '' }]),
    ...parts.slice(0, -1).map((part, at) => ({ label: part, folder: parts.slice(0, at + 1).join('/') })),
  ];
  const name = parts.at(-1);
  return (
    <nav data-slot="file-path" aria-label={said.label}>
      <ol data-slot="file-path-steps">
        {steps.map((step, at) => (
          <li
            key={step.folder}
            data-slot="file-path-step"
            data-root={(root !== undefined && at === 0) || undefined}
          >
            {onFolder ? (
              <button type="button" data-slot="file-path-folder" onClick={() => onFolder(step.folder)}>
                {step.label}
              </button>
            ) : (
              <span data-slot="file-path-label">{step.label}</span>
            )}
            <span data-slot="file-path-mark" aria-hidden="true">
              /
            </span>
          </li>
        ))}
        {name !== undefined && (
          <li data-slot="file-path-step">
            <span data-slot="file-path-name" aria-current="location">
              {name}
            </span>
          </li>
        )}
      </ol>
    </nav>
  );
}
