import { createCssVariablesTheme, createHighlighterCore, type LanguageInput } from 'shiki/core';
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript';
import type { Highlighted, Highlighter } from './host.tsx';

const THEME = createCssVariablesTheme({
  name: 'oriel',
  variablePrefix: '--oriel-code-',
  variableDefaults: {},
  fontStyle: false,
});
const TOKEN = /var\(--oriel-code-([\w-]+)\)/;

export async function createHighlighter(languages: LanguageInput[]): Promise<Highlighter> {
  const core = await createHighlighterCore({
    themes: [THEME],
    langs: languages,
    engine: createJavaScriptRegexEngine(),
  });
  const known = new Set(core.getLoadedLanguages());
  return (code: string, language: string): Highlighted => {
    if (!known.has(language)) return { lines: code.split('\n').map((text) => [{ text }]) };
    const lines = core.codeToTokensBase(code, { lang: language, theme: 'oriel' });
    return {
      lines: lines.map((line) =>
        line.map((token) => {
          const name = TOKEN.exec(token.color ?? '')?.[1];
          return name && name !== 'foreground'
            ? { text: token.content, token: name }
            : { text: token.content };
        }),
      ),
    };
  };
}
