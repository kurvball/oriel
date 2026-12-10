import type { Options } from 'mdast-util-from-markdown';
import { gfm } from 'micromark-extension-gfm';

type Extension = NonNullable<Options['extensions']>[number];
type Records = NonNullable<Extension['text']>;
type Construct = Exclude<NonNullable<Records[string]>, unknown[]>;
type Tokenizer = Construct['tokenize'];
type Context = ThisParameterType<Tokenizer>;
type State = Parameters<Tokenizer>[1];
type Resolver = NonNullable<Construct['resolveAll']>;
type Events = Parameters<Resolver>[0];
type Walked = { _gfmAutolinkLiteralWalkedInto?: boolean };

const WALKED = '_gfmAutolinkLiteralWalkedInto';
const OPENS = '_open';
const CLOSES = '_close';

export const WASTE_START = 20_000;
export const WASTE_PER_CHARACTER = 20;
export const SCAN_START = 1_000_000;
export const SCAN_PER_EVENT = 50;
const SHIFT_WEIGHT = 0.1;
const FOOTNOTE_REACH = 10_000;

interface Account {
  start: number;
  wasted: number;
}

const accounts = new WeakMap<Events, Account>();

function accountOf(context: Context): Account {
  const known = accounts.get(context.events);
  if (known) return known;
  const account = { start: context.now().offset, wasted: 0 };
  accounts.set(context.events, account);
  return account;
}

function guarded(tokenizerOf: (context: Context) => Tokenizer): Tokenizer {
  return function (effects, ok, nok) {
    const account = accountOf(this);
    const from = this.now().offset;
    const allowed = WASTE_START + WASTE_PER_CHARACTER * (from - account.start) - account.wasted;
    if (allowed <= 0) return nok;
    let steps = 0;
    let done = false;
    const settle =
      (state: State, kept: boolean): State =>
      (code) => {
        if (!done) {
          done = true;
          account.wasted += kept ? Math.max(0, steps - (this.now().offset - from)) : steps;
        }
        return state(code);
      };
    const watch =
      (state: State): State =>
      (code) => {
        if (done) return state(code);
        steps += 1;
        if (steps > allowed) {
          done = true;
          account.wasted += steps;
          return nok(code);
        }
        const next = state(code);
        return done || next === undefined ? next : watch(next);
      };
    return watch(tokenizerOf(this).call(this, effects, settle(ok, true), settle(nok, false)));
  };
}

function join(events: Events): void {
  const last = events.length - 1;
  const open = events[last];
  const before = events[last - 1];
  if (
    open?.[0] !== 'enter' ||
    open[1].type !== 'data' ||
    before?.[0] !== 'exit' ||
    before[1].type !== 'data' ||
    events[last - 2]?.[1] !== before[1]
  )
    return;
  const walked = open[1] as Walked;
  walked[WALKED] ||= (before[1] as Walked)[WALKED];
  open[1].start = before[1].start;
  events.splice(last - 2, 2);
}

const joining = (original: Construct['previous']): NonNullable<Construct['previous']> =>
  function (code) {
    join(this.events);
    return original ? original.call(this, code) : true;
  };

function merged(events: Events): Events {
  let kept = 0;
  for (let index = 0; index < events.length; index += 1) {
    const event = events[index]!;
    const last = events[kept - 1];
    if (event[0] === 'enter' && event[1].type === 'data' && last?.[0] === 'exit' && last[1].type === 'data') {
      last[1].end = events[index + 1]![1].end;
      index += 1;
      continue;
    }
    events[kept] = event;
    kept += 1;
  }
  events.length = kept;
  return events;
}

function capped(events: Events, context: Context, type: string): Events {
  const allowed = SCAN_START + SCAN_PER_EVENT * events.length;
  const open: { at: number; marker: number }[] = [];
  const counts = new Map<number, number>();
  let spent = 0;
  for (let index = 0; index < events.length; index += 1) {
    const [kind, token] = events[index]!;
    if (kind !== 'enter' || token.type !== type) continue;
    if (spent > allowed) {
      token.type = 'data';
      continue;
    }
    const marker = context.sliceSerialize(token).charCodeAt(0);
    let matched = false;
    if (token[CLOSES] && (counts.get(marker) ?? 0) > 0) {
      for (let last = open.pop(); last !== undefined; last = open.pop()) {
        counts.set(last.marker, counts.get(last.marker)! - 1);
        if (last.marker === marker) {
          spent += index - last.at + SHIFT_WEIGHT * (events.length - last.at);
          matched = true;
          break;
        }
      }
    } else if (token[CLOSES]) spent += index;
    if (token[OPENS] && !matched) {
      open.push({ at: index, marker });
      counts.set(marker, (counts.get(marker) ?? 0) + 1);
    }
  }
  return events;
}

const SEQUENCES = ['attentionSequence', 'strikethroughSequenceTemporary'];

const cappedSpan: Resolver = (events, context) =>
  SEQUENCES.reduce((all, type) => capped(all, context, type), events);

const settled =
  (resolve: Resolver | undefined, type?: string): Resolver =>
  (events, context) =>
    merged(resolve ? resolve(type ? capped(events, context, type) : events, context) : events);

const borrowedOf = new WeakMap<object, Map<string, Construct>>();

function originalOf(context: Context, name: string): Construct {
  const text = context.parser.constructs.text;
  let found = borrowedOf.get(text);
  if (!found) {
    found = new Map();
    for (const list of Object.values(text)) {
      for (const construct of [list ?? []].flat()) {
        if (construct.name) found.set(construct.name, construct);
      }
    }
    borrowedOf.set(text, found);
  }
  return found.get(name)!;
}

interface Borrowed {
  name: string;
  codes: number[];
  previous?: boolean;
  resolve?: boolean;
  resolveTo?: boolean;
  resolveAll?: string;
  type?: string;
}

const BORROWED: Borrowed[] = [
  { name: 'lineEnding', codes: [-5, -4, -3] },
  { name: 'labelStartImage', codes: [33], resolveAll: 'labelEnd' },
  { name: 'characterReference', codes: [38] },
  { name: 'attention', codes: [42, 95], resolveAll: 'attention', type: 'attentionSequence' },
  { name: 'autolink', codes: [60] },
  { name: 'htmlText', codes: [60] },
  { name: 'labelStartLink', codes: [91], resolveAll: 'labelEnd' },
  { name: 'hardBreakEscape', codes: [92] },
  { name: 'characterEscape', codes: [92] },
  { name: 'labelEnd', codes: [93], resolveAll: 'labelEnd', resolveTo: true },
  { name: 'codeText', codes: [96], previous: true, resolve: true },
];

const resolvers = new Map<string, Resolver>();

function resolverFor(name: string, type?: string): Resolver {
  const known = resolvers.get(name);
  if (known) return known;
  const resolver: Resolver = (events, context) =>
    settled(originalOf(context, name).resolveAll, type)(events, context);
  resolvers.set(name, resolver);
  return resolver;
}

const mergeOnly: Resolver = (events) => merged(events);

function borrowed({ name, previous, resolve, resolveTo, resolveAll, type }: Borrowed): Construct {
  return {
    name: `bounded-${name}`,
    tokenize: guarded((context) => originalOf(context, name).tokenize),
    resolveAll: resolveAll ? resolverFor(resolveAll, type) : mergeOnly,
    previous: joining(
      previous
        ? function (code) {
            return originalOf(this, name).previous!.call(this, code);
          }
        : undefined,
    ),
    ...(resolve && { resolve: (events, context) => originalOf(context, name).resolve!(events, context) }),
    ...(resolveTo && {
      resolveTo: (events, context) => originalOf(context, name).resolveTo!(events, context),
    }),
  };
}

function core(): Extension {
  const text: Records = {};
  const made = new Map<string, Construct>();
  for (const each of BORROWED) {
    const construct = borrowed(each);
    made.set(each.name, construct);
    for (const code of each.codes) {
      const there = text[code];
      text[code] = there ? [...[there].flat(), construct] : construct;
    }
  }
  return {
    text,
    string: { 38: made.get('characterReference')!, 92: made.get('characterEscape')! },
    insideSpan: { null: [{ resolveAll: cappedSpan }] },
    disable: { null: BORROWED.map((each) => each.name) },
  };
}

function footnoteCall(original: Construct): Construct {
  const tokenize = guarded(() => original.tokenize);
  return {
    ...original,
    tokenize(effects, ok, nok) {
      if (!this.parser.gfmFootnotes?.length) return nok;
      const floor = Math.max(0, this.events.length - FOOTNOTE_REACH);
      for (let index = this.events.length - 1; index >= floor; index -= 1) {
        const type = this.events[index]![1].type;
        if (type === 'labelImage') return tokenize.call(this, effects, ok, nok);
        if (['gfmFootnoteCall', 'labelLink', 'label', 'image', 'link'].includes(type)) return nok;
      }
      return nok;
    },
  };
}

function bounded(original: Construct): Construct {
  const previous = joining(original.previous);
  if (original.name === 'tasklistCheck') return { ...original, previous };
  if (original.name === 'gfmPotentialFootnoteCall') return { ...footnoteCall(original), previous };
  const type = original.name === 'strikethrough' ? 'strikethroughSequenceTemporary' : undefined;
  return {
    ...original,
    previous,
    tokenize: guarded(() => original.tokenize),
    resolveAll: original.resolveAll ? settled(original.resolveAll, type) : mergeOnly,
  };
}

function boundedGfm(): Extension {
  const whole = gfm();
  const made = new Map<Construct, Construct>();
  const swap = (construct: Construct) => {
    const known = made.get(construct);
    if (known) return known;
    const fresh = bounded(construct);
    made.set(construct, fresh);
    return fresh;
  };
  const text: Records = {};
  for (const [code, list] of Object.entries(whole.text ?? {})) {
    text[code] = [list ?? []].flat().map(swap);
  }
  return {
    ...whole,
    text,
    insideSpan: { null: [{ resolveAll: cappedSpan }, ...(whole.insideSpan?.null ?? [])] },
  };
}

export function syntaxOf(full: boolean): Extension[] {
  return full ? [core(), boundedGfm()] : [core()];
}
