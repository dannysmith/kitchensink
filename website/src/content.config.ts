import { defineCollection } from 'astro:content'
import { docsLoader } from '@astrojs/starlight/loaders'
import { docsSchema } from '@astrojs/starlight/schema'
import { z } from 'astro/zod'

export const collections = {
  docs: defineCollection({
    // A page's address is its path. The default drops dots, so releases 1.1.0 and
    // 11.0 would share one
    loader: docsLoader({
      generateId: ({ entry }) => entry.replace(/\.mdx?$/, ''),
    }),
    schema: docsSchema({
      extend: z.object({
        // Release pages have these two. The product is the folder it's built
        // from, as in its release tag
        date: z.coerce.date().optional(),
        product: z.enum(['desktop', 'apple', 'cli', 'server']).optional(),
        // false hides the page actions, for pages with no Markdown behind them
        pageActions: z.boolean().optional(),
      }),
    }),
  }),
}
