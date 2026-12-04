import starlight from '@astrojs/starlight';
import { defineConfig } from 'astro/config';
import starlightLinksValidator from 'starlight-links-validator';
import starlightLlmsTxt from 'starlight-llms-txt';

const site = process.env.DOCS_SITE || 'https://oriel.kurvball.ca';
const base = (process.env.DOCS_BASE || '').replace(/\/+$/, '');

const llmsTxt = starlightLlmsTxt({
  description:
    'Oriel is a React UI library for AI products: the moments a person watches agents work, steps in and decides. Its components draw a neutral run model (runs, turns, steps, asks and documents), and it runs nothing itself.',
  details:
    'Components take the view model or plain props, never events. Model types come from `@kurvball/oriel/core`, components and hooks from `@kurvball/oriel`. Every visible word is a prop named `words`.',
  customSets: [
    {
      label: 'Start',
      paths: ['index', 'get-started', 'tutorial/**'],
      description: 'what Oriel is and how to install it',
    },
    {
      label: 'Learn',
      paths: ['concepts/**'],
      description: 'the run model, recordings and adapters, slots and styling',
    },
    {
      label: 'Do',
      paths: ['guides/**', 'recipes/**', 'examples/**'],
      description: 'guides, recipes and examples for one task each',
    },
    { label: 'For agents', paths: ['agent-skill'], description: 'the skill Oriel ships for coding agents' },
    {
      label: 'Look up',
      paths: ['reference/**', 'upgrade/**', 'changelog'],
      description: 'the CLI, the JSON contract, the library API, versions and the changelog',
    },
  ],
  exclude: ['404'],
});

export default defineConfig({
  site,
  ...(base && { base }),
  integrations: [
    starlight({
      title: 'Oriel',
      description:
        'React components and hooks for AI products: the moments a person watches agents work, steps in and decides.',
      social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/kurvball/oriel' }],
      editLink: { baseUrl: 'https://github.com/kurvball/oriel/edit/main/docs/' },
      components: { SiteTitle: './src/components/SiteTitle.astro' },
      lastUpdated: false,
      favicon: '/favicon.svg',
      disable404Route: true,
      plugins: [
        llmsTxt,
        ...(base
          ? []
          : [
              starlightLinksValidator({ errorOnRelativeLinks: false, exclude: ['/llms*.txt', '/schema/**'] }),
            ]),
      ],
      sidebar: [
        {
          label: 'Start',
          items: [
            { label: 'Overview', link: '/' },
            { label: 'Get started', link: '/get-started/' },
            { label: 'Tutorial: build a conversation', link: '/tutorial/' },
          ],
        },
        {
          label: 'Learn',
          items: [
            {
              label: 'Concepts',
              items: [
                { label: 'The run model', link: '/concepts/run-model/' },
                { label: 'Recordings and adapters', link: '/concepts/recordings/' },
                { label: 'Slots and styling', link: '/concepts/slots-and-styling/' },
              ],
            },
          ],
        },
        {
          label: 'Do',
          items: [
            { label: 'Guides', items: [{ autogenerate: { directory: 'guides' } }] },
            { label: 'Recipes', items: [{ autogenerate: { directory: 'recipes' } }] },
            { label: 'Examples', items: [{ autogenerate: { directory: 'examples' } }] },
          ],
        },
        {
          label: 'Look up',
          items: [
            {
              label: 'Reference',
              items: [
                { label: 'CLI', link: '/reference/cli/' },
                { label: 'JSON contract', link: '/reference/json/' },
                {
                  label: 'Library API',
                  items: [
                    { label: 'Components', items: [{ autogenerate: { directory: 'reference/components' } }] },
                    { label: 'Hooks', link: '/reference/hooks/' },
                    { label: 'Core', link: '/reference/core/' },
                    { label: 'Slots and data attributes', link: '/reference/slots/' },
                    { label: 'Tokens', link: '/reference/tokens/' },
                  ],
                },
                { label: 'Versions and releases', link: '/reference/versioning/' },
              ],
            },
            { label: 'Upgrade guides', items: [{ label: 'Upgrade to 1.0', link: '/upgrade/v1/' }] },
            { label: 'Changelog', link: '/changelog/' },
          ],
        },
        { label: 'For agents', items: [{ label: 'Agent skill', link: '/agent-skill/' }] },
      ],
    }),
  ],
});
