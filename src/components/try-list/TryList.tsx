import { CheckMark, CloseMark } from '../../primitives/icons.tsx';
import { OrielTip } from '../../primitives/popups.tsx';
import { useWords } from '../../primitives/words.tsx';
import type { TryKind } from '../try-frame/index.ts';

export type TryVerdict = 'same' | 'said' | 'unsaid' | 'new' | 'fails';

export interface TryItem {
  id: string;
  name: string;
  kind?: TryKind;
  verdict?: TryVerdict | null;
  works?: boolean | null;
}

export interface TryListSpoken {
  number: number;
  name: string;
  verdict?: string;
  said: string;
}

export interface TryListWords {
  label: string;
  works: string;
  doesnt: string;
  untried: string;
  verdicts: Record<TryVerdict, string>;
  item: (item: TryListSpoken) => string;
}

export const TRY_LIST_WORDS: TryListWords = {
  label: 'Tries',
  works: 'Works',
  doesnt: 'Doesn’t work',
  untried: 'Not tried yet',
  verdicts: {
    same: 'As on the base',
    said: 'Changed, and said so',
    unsaid: 'Changed without saying so',
    new: 'New',
    fails: 'Fails on the head',
  },
  item: ({ number, name, verdict, said }) => [`${number}. ${name}`, verdict, said].filter(Boolean).join('. '),
};

export interface TryListProps {
  tries: TryItem[];
  current?: string;
  onPick: (id: string) => void;
  words?: Partial<TryListWords>;
}

export function TryList({ tries, current, onPick, words }: TryListProps) {
  const said = useWords('TryList', TRY_LIST_WORDS, words);
  return (
    <nav data-slot="try-list" aria-label={said.label}>
      <ol data-slot="try-list-items">
        {tries.map((each, at) => {
          const answer = each.works === true ? 'works' : each.works === false ? 'doesnt' : 'untried';
          const label = said.item({
            number: at + 1,
            name: each.name,
            verdict: each.verdict ? said.verdicts[each.verdict] : undefined,
            said: said[answer],
          });
          return (
            <li key={each.id} data-slot="try-list-item">
              <OrielTip content={label}>
                <button
                  type="button"
                  data-slot="try-list-pick"
                  data-said={answer}
                  data-verdict={each.verdict ?? undefined}
                  data-kind={each.kind}
                  aria-label={label}
                  aria-current={each.id === current ? 'step' : undefined}
                  onClick={() => onPick(each.id)}
                >
                  <span data-slot="try-list-number">{at + 1}</span>
                  {answer !== 'untried' && (
                    <span data-slot="try-list-said">
                      {answer === 'works' ? <CheckMark /> : <CloseMark />}
                    </span>
                  )}
                </button>
              </OrielTip>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
