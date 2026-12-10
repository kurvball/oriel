import {
  FilePath,
  FileTree,
  NodeMap,
  PageList,
  PageView,
  SourceView,
  type PageTarget,
} from '@kurvball/oriel';
import { useState } from 'react';
import { FILES, GROUPS, PAGES, TREE } from './pages.ts';

const KNOWN = PAGES.map((page) => page.id);
const AT_PAGE = new Set(KNOWN);

interface Opened {
  path: string;
  line?: number;
  end?: number;
}

export function CodePagesScreen() {
  const [view, setView] = useState<'pages' | 'files'>('pages');
  const [current, setCurrent] = useState('overview');
  const [section, setSection] = useState<string | undefined>();
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState<string | null>(null);
  const [asked, setAsked] = useState(0);
  const [opened, setOpened] = useState<Opened>({ path: 'apps/web/basket/total.ts' });
  const [source, setSource] = useState(false);
  const page = PAGES.find((each) => each.id === current) ?? PAGES[0]!;
  const file = FILES[opened.path];
  const toPage = (id: string) => {
    setCurrent(id);
    setSection(undefined);
    setFocused(null);
    setView('pages');
  };
  const toFile = (path: string, line?: number, end?: number) => {
    setOpened({ path, line, end });
    setAsked(asked + 1);
    setSource(false);
    setView('files');
  };
  const open = (target: PageTarget) =>
    target.kind === 'page' ? toPage(target.id) : toFile(target.path, target.line, target.end);
  const openCard = (id: string) => (AT_PAGE.has(id) ? toPage(id) : toFile(id));
  return (
    <article className="page gate">
      <h1>Code pages</h1>
      <p>
        Pages a model wrote about a shop's code, with a map of each area, and the files they point to with a
        note beside each function.
      </p>
      <div className="tabs" role="group" aria-label="Show">
        <button
          type="button"
          data-oriel-button={view === 'pages' ? 'primary' : 'plain'}
          aria-pressed={view === 'pages'}
          onClick={() => setView('pages')}
        >
          Pages
        </button>
        <button
          type="button"
          data-oriel-button={view === 'files' ? 'primary' : 'plain'}
          aria-pressed={view === 'files'}
          onClick={() => setView('files')}
        >
          Files
        </button>
      </div>
      {view === 'pages' ? (
        <div className="code-grid">
          <PageList
            groups={GROUPS}
            current={page.id}
            sections={page.sections.map((each) => ({ id: each.id, title: each.heading }))}
            query={query}
            onQueryChange={setQuery}
            onPage={toPage}
            onSection={(id) => {
              setSection(id);
              setAsked(asked + 1);
            }}
          />
          <div className="code-main">
            <PageView
              key={page.id}
              title={page.name}
              trail={page.trail}
              summary={page.summary}
              links={page.links}
              sections={page.sections}
              section={section}
              request={asked}
              pages={KNOWN}
              changed={page.id === 'area:basket' ? ['apps/web/basket/total.ts'] : undefined}
              level={2}
              onOpen={open}
            >
              <NodeMap
                nodes={page.nodes}
                edges={page.edges}
                columns={page.columns}
                lines={page.lines}
                start="fit"
                focused={focused}
                onFocusChange={setFocused}
                onOpen={openCard}
              />
            </PageView>
          </div>
        </div>
      ) : (
        <div className="code-grid">
          <FileTree files={TREE} current={opened.path} onFile={(path) => toFile(path)} />
          <div className="code-main">
            <FilePath path={opened.path} root="shop" />
            <SourceView
              key={opened.path}
              path={opened.path}
              text={file?.text}
              language={file?.language}
              state={file ? (file.state ?? 'text') : 'missing'}
              summary={file?.summary}
              notes={file?.notes}
              line={opened.line}
              end={opened.end}
              request={asked}
              changed={opened.path === 'apps/web/basket/total.ts'}
              markdown={file?.language === 'md'}
              source={source}
              onSourceChange={setSource}
              onOpenFile={toFile}
            />
          </div>
        </div>
      )}
    </article>
  );
}
