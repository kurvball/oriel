import { createReadStream, existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { createRequire } from 'node:module';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, webkit, type Browser, type BrowserType, type Page } from 'playwright-core';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DIST = join(ROOT, 'playground/dist');
const POLICY = "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'";
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const TYPES: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json',
};

export interface Route {
  path: string;
  name: string;
}

const slugOf = (name: string): string => name.replace(/([a-z\d])([A-Z])/g, '$1-$2').toLowerCase();

export function storyRoutes(source: string, file: string): Route[] {
  const title = /title:\s*'([^']+)'/.exec(source)?.[1];
  if (!title) throw new Error(`${file} has no literal title.`);
  const component = title.split('/').at(-1)!;
  return [...source.matchAll(/^export const (\w+)\s*=/gm)]
    .map((match) => match[1]!)
    .filter((name) => !name.startsWith('__'))
    .map((name) => ({ path: `#/c/${slugOf(component)}/${slugOf(name)}`, name: `${component} · ${name}` }));
}

export function routes(root: string = ROOT): Route[] {
  const components = join(root, 'src/components');
  const stories = readdirSync(components).flatMap((folder) =>
    readdirSync(join(components, folder))
      .filter((file) => file.endsWith('.stories.tsx'))
      .flatMap((file) => storyRoutes(readFileSync(join(components, folder, file), 'utf8'), file)),
  );
  const screens = readdirSync(join(root, 'playground/screens')).map((slug) => ({
    path: `#/s/${slug}`,
    name: `Screen · ${slug}`,
  }));
  return [...stories, ...screens];
}

function serve(): Promise<{ server: Server; base: string }> {
  const server = createServer((request, response) => {
    const path = normalize(decodeURIComponent((request.url ?? '/').split('?')[0]!)).replace(
      /^(\.\.[/\\])+/,
      '',
    );
    let file = join(DIST, path);
    if (!file.startsWith(DIST) || !existsSync(file) || statSync(file).isDirectory())
      file = join(DIST, 'index.html');
    response.writeHead(200, {
      'content-type': TYPES[extname(file)] ?? 'application/octet-stream',
      'content-security-policy': POLICY,
    });
    createReadStream(file).pipe(response);
  });
  return new Promise((resolve) =>
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      resolve({
        server,
        base: `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}/`,
      });
    }),
  );
}

interface Axe {
  run: (
    target: Element | null,
    options: { runOnly: { type: string; values: string[] } },
  ) => Promise<{ violations: { id: string; nodes: unknown[] }[] }>;
}

interface Pass {
  name: string;
  scheme: 'light' | 'dark';
  attributes: Record<string, string>;
}

const PASSES: Pass[] = [
  { name: 'light', scheme: 'light', attributes: {} },
  { name: 'dark', scheme: 'dark', attributes: {} },
  {
    name: 'dense',
    scheme: 'light',
    attributes: { 'data-contrast': 'more', 'data-density': 'compact', 'data-text-scale': 'large' },
  },
];

async function selectionAsk(page: Page, base: string, where: string): Promise<string[]> {
  const problems: string[] = [];
  const said = (problem: string) => problems.push(`${where} SelectionAsk · Selecting: ${problem}`);
  await page.goto(`${base}#/c/selection-ask/selecting`);
  const words = page.locator('[data-slot="selection-ask"] > p').first();
  await words.waitFor();
  const box = await words.boundingBox();
  if (!box) return [...problems, `${where} SelectionAsk · Selecting: the words have no box`];
  const popup = page.locator('[data-slot="selection-ask-popup"]');
  await page.mouse.move(box.x + 2, box.y + 8);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.6, box.y + 8, { steps: 6 });
  if (await popup.isVisible()) said('it opened before the pointer let go');
  await page.mouse.up();
  const field = page.getByRole('textbox', { name: 'Your question about the selected words' });
  try {
    await field.waitFor({ timeout: 3000 });
  } catch {
    said('it did not open after a selection');
    return problems;
  }
  await field.click();
  await field.fill('Why does it never retry?');
  if (!(await field.isVisible())) said('it closed when the person clicked its field');
  await page.getByRole('button', { name: 'Ask', exact: true }).click();
  try {
    await popup.waitFor({ state: 'hidden', timeout: 3000 });
  } catch {
    said('it stayed open after the question was sent');
  }
  return problems;
}

async function runTree(page: Page, base: string, where: string): Promise<string[]> {
  const problems: string[] = [];
  const said = (problem: string) => problems.push(`${where} RunTree · Nested fork: ${problem}`);
  await page.goto(`${base}#/c/run-tree/nested-fork`);
  const items = page.getByRole('treeitem');
  await items.first().waitFor();
  const focused = () =>
    page.evaluate(
      () => document.activeElement?.querySelector('[data-slot="run-tree-title"]')?.textContent ?? '',
    );
  const titles = await page.locator('[data-slot="run-tree-title"]').allTextContents();
  if ((await items.first().getAttribute('tabindex')) !== '0') said('its first run is not in the tab order');
  await items.first().focus();
  const moves: [string, string | undefined][] = [
    ['ArrowDown', titles[1]],
    ['ArrowRight', titles[2]],
    ['ArrowLeft', titles[1]],
    ['End', titles.at(-1)],
    ['Home', titles[0]],
  ];
  for (const [key, expected] of moves) {
    await page.keyboard.press(key);
    const now = await focused();
    if (now !== expected) said(`${key} moved to “${now}”, not “${expected}”`);
  }
  return problems;
}

async function check(engine: BrowserType, base: string, all: Route[], axe: string): Promise<string[]> {
  const problems: string[] = [];
  const browser: Browser = await engine.launch();
  try {
    for (const pass of PASSES) {
      const context = await browser.newContext({ colorScheme: pass.scheme, reducedMotion: 'reduce' });
      await context.addInitScript(() => {
        const seen: string[] = [];
        (globalThis as unknown as { orielRefused: string[] }).orielRefused = seen;
        document.addEventListener('securitypolicyviolation', (event) =>
          seen.push(
            `${event.violatedDirective} refused ${event.blockedURI || 'inline'} (${event.sourceFile || 'the page'}:${event.lineNumber})`,
          ),
        );
      });
      const page = await context.newPage();
      let said: string[] = [];
      page.on('console', (message) => {
        if (message.type() === 'error' || message.type() === 'warning') said.push(message.text());
      });
      page.on('pageerror', (error) => said.push(error.message));
      for (const [index, route] of all.entries()) {
        said = [];
        await page.goto(`${base}${route.path}`);
        await page.locator('main h1').first().waitFor();
        await page.evaluate((attributes) => {
          for (const [name, value] of Object.entries(attributes))
            document.documentElement.setAttribute(name, value);
        }, pass.attributes);
        await page.waitForTimeout(200);
        if (!(await page.evaluate("typeof globalThis.axe !== 'undefined'"))) await page.evaluate(axe);
        const found = await page.evaluate(
          async ({ tags, whole }) => {
            const runner = (globalThis as unknown as { axe: Axe }).axe;
            const target = whole
              ? document.documentElement
              : (document.querySelector('[data-story]') ?? document.querySelector('main'));
            const result = await runner.run(target, { runOnly: { type: 'tag', values: tags } });
            return result.violations.map((violation) => `${violation.id} (${violation.nodes.length})`);
          },
          { tags: TAGS, whole: index === 0 },
        );
        const refused = await page.evaluate(() => {
          const seen = (globalThis as unknown as { orielRefused: string[] }).orielRefused;
          return seen.splice(0, seen.length);
        });
        const where = `${engine.name()} ${pass.name} ${route.name}${index === 0 ? ' (the whole page)' : ''}`;
        for (const violation of found) problems.push(`${where}: axe ${violation}`);
        for (const message of refused) problems.push(`${where}: policy: ${message}`);
        for (const message of said) problems.push(`${where}: console: ${message}`);
      }
      if (pass.name === 'light') {
        problems.push(...(await selectionAsk(page, base, engine.name())));
        problems.push(...(await runTree(page, base, engine.name())));
      }
      await context.close();
    }
  } finally {
    await browser.close();
  }
  return problems;
}

async function main(): Promise<void> {
  if (!existsSync(join(DIST, 'index.html')))
    throw new Error('Build the playground first: pnpm playground:build');
  const wanted = process.argv.includes('--engine')
    ? process.argv[process.argv.indexOf('--engine') + 1]
    : 'all';
  const engines = [chromium, webkit].filter((engine) => wanted === 'all' || engine.name() === wanted);
  const axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
  const all = routes();
  const { server, base } = await serve();
  try {
    const problems: string[] = [];
    for (const engine of engines) problems.push(...(await check(engine, base, all, axe)));
    const checked = `${all.length} routes in ${engines.map((engine) => engine.name()).join(' and ')}, ${PASSES.length} passes each`;
    if (problems.length > 0) {
      process.stderr.write(`${problems.join('\n')}\n\n${problems.length} problem(s) in ${checked}.\n`);
      process.exitCode = 1;
    } else process.stdout.write(`No axe violation, console error or policy refusal in ${checked}.\n`);
  } finally {
    server.close();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
