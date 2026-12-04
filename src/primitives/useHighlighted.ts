import { useEffect, useState } from 'react';
import { useHost, type Highlighted } from './host.tsx';

export function useHighlighted(
  code: string,
  language: string | undefined,
  given?: Highlighted,
): Highlighted | null {
  const { highlighter } = useHost();
  const [found, setFound] = useState<{ key: string; value: Highlighted } | null>(null);
  const key = `${language ?? ''}\n${code}`;
  useEffect(() => {
    if (given || !highlighter || !language) return undefined;
    let live = true;
    Promise.resolve()
      .then(() => highlighter(code, language))
      .then(
        (value) => {
          if (live) setFound({ key, value });
        },
        () => {},
      );
    return () => {
      live = false;
    };
  }, [code, language, highlighter, given, key]);
  if (given) return given;
  return found?.key === key ? found.value : null;
}
