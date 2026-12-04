import type { Doc, Section } from './model.ts';

const HEADING = /^(#{1,2})\s+(.+?)\s*#*\s*$/;
const FENCE = /^\s*(`{3,}|~{3,})/;

const slug = (heading: string, taken: Set<string>): string => {
  const base =
    heading
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-|-$/g, '') || 'section';
  let id = base;
  for (let n = 2; taken.has(id); n += 1) id = `${base}-${n}`;
  taken.add(id);
  return id;
};

export function docFromMarkdown(id: string, markdown: string, fallbackTitle: string, previous?: Doc): Doc {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  let title = '';
  let fence: string | null = null;
  const parts: { heading: string; lines: string[] }[] = [{ heading: '', lines: [] }];
  for (const line of lines) {
    const opening = FENCE.exec(line)?.[1];
    if (opening && (fence === null || opening.startsWith(fence))) fence = fence === null ? opening : null;
    const heading = fence === null ? HEADING.exec(line) : null;
    if (heading && heading[1] === '#' && title === '') title = heading[2]!;
    else if (heading && heading[1] === '##') parts.push({ heading: heading[2]!, lines: [] });
    else parts.at(-1)!.lines.push(line);
  }
  const taken = new Set<string>();
  const before = new Map(previous?.sections.map((section) => [section.id, section]));
  const sections: Section[] = parts
    .map((part) => ({ heading: part.heading, text: part.lines.join('\n').trim() }))
    .filter((part) => part.heading !== '' || part.text !== '')
    .map((part) => {
      const sectionId = part.heading === '' ? slug('opening', taken) : slug(part.heading, taken);
      const old = before.get(sectionId);
      const oldText = old?.blocks.map((block) => (block.kind === 'text' ? block.text : '')).join('\n\n');
      const section: Section = {
        id: sectionId,
        heading: part.heading,
        state: 'ready',
        blocks: [{ kind: 'text', text: part.text }],
      };
      if (previous && oldText !== part.text) {
        section.state = 'changed';
        if (oldText !== undefined) section.before = oldText;
      }
      return section;
    });
  return { id, title: title || fallbackTitle, state: 'ready', sections };
}
