import starlight from '@astrojs/starlight'
import { defineConfig } from 'astro/config'
import AutoImport from 'astro-auto-import'
import starlightKbd from 'starlight-kbd'
import starlightLlmsTxt from 'starlight-llms-txt'
import starlightPageActions from 'starlight-page-actions'
import starlightThemeFlexoki from 'starlight-theme-flexoki'

import { DESCRIPTION, GITHUB_REPO } from './src/consts.ts'

export default defineConfig({
  site: 'https://kitchensink.danny.is',
  integrations: [
    starlight({
      title: 'Kitchen Sink',
      description: DESCRIPTION,
      logo: { src: './src/assets/icon.png', alt: '' },
      favicon: '/favicon.png',
      social: [{ icon: 'github', label: 'GitHub', href: GITHUB_REPO }],
      components: { Footer: './src/components/Footer.astro' },
      plugins: [
        starlightThemeFlexoki({ accentColor: 'orange' }),
        starlightLlmsTxt(),
        starlightKbd({
          types: [
            { id: 'mac', label: 'macOS', detector: 'apple', default: true },
            { id: 'windows', label: 'Windows', detector: 'windows' },
            { id: 'linux', label: 'Linux', detector: 'linux' },
          ],
        }),
        // Giving this a `baseUrl` makes it overwrite starlight-llms-txt's llms.txt
        starlightPageActions({ actions: { chatgpt: false } }),
      ],
      sidebar: [
        {
          label: 'Start here',
          items: ['getting-started', 'installation', 'philosophy'],
        },
        {
          label: 'Desktop app',
          items: [{ slug: 'desktop/overview', label: 'Overview' }],
        },
        {
          label: 'iPhone, Watch and Mac',
          items: ['apple/iphone', 'apple/watch', 'apple/mac'],
        },
        {
          label: 'Command line',
          items: [{ slug: 'cli/overview', label: 'Overview' }],
        },
        {
          label: 'Web API',
          items: [{ slug: 'api/overview', label: 'Overview' }],
        },
        {
          label: 'Reference',
          collapsed: true,
          items: [
            'reference/keyboard-shortcuts',
            'reference/commands',
            'reference/settings',
            'reference/cli',
            'reference/api',
            'reference/troubleshooting',
          ],
        },
        { label: 'Releases', link: '/releases/' },
      ],
    }),
    // Every .mdx file can use these without importing them. Keep the list in
    // step with AGENTS.md
    AutoImport({
      imports: [
        {
          'starlight-kbd/components': ['Kbd'],
          '@astrojs/starlight/components': [
            'Aside',
            'FileTree',
            'LinkCard',
            'Steps',
            'TabItem',
            'Tabs',
          ],
        },
      ],
    }),
  ],
})
