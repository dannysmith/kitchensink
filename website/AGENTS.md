# Kitchen Sink's website

The homepage and docs at `kitchensink.danny.is`, built with Astro 7 and Starlight, with the Flexoki theme. It deploys to GitHub Pages when a change to `website/` reaches `main`.

## Commands

```bash
bun run check:all   # types, lint, formatting, unused code and a build. Run before finishing
bun run fix:all     # fixes lint and formatting
bun run dev         # the dev server. Danny runs this, so never start it
```

## Where things are

- **The homepage** (`src/pages/index.astro`) isn't a Starlight page. It has its own layout, header, footer and stylesheet (`src/styles/site.css`).
- **The docs** are in `src/content/docs/`, with a folder for each app. `reference/` says what things do, and the other pages say how to use them.
- **The sidebar** is written by hand in `astro.config.ts`, so a new page has to be added to it.
- **Release pages** go in `src/content/docs/releases/`. A page with a `date` and a `product` is a release, and `src/pages/releases/index.astro` lists them.
- **`src/assets/icon.png` and `public/favicon.png`** are copies of the app's icon, so don't edit them.

## Writing docs

- Every page is `.mdx`, named in kebab-case, with a `title` and a `description`.
- Use the active voice, second person and present tense. Say plainly when something isn't built yet.
- Internal links are absolute and end with a slash, such as `/reference/settings/`.
- These can be used in any page without importing them: `Aside`, `FileTree`, `Kbd`, `LinkCard`, `Steps`, `TabItem` and `Tabs`. Importing one as well breaks the build.
- Give a shortcut for each platform: `<Kbd mac="Cmd+S" windows="Ctrl+S" linux="Ctrl+S" />`.

## Worth knowing

- **Keep TypeScript on 6.** `astro check` doesn't support 7. Astro's experimental replacement, `@astrojs/ts-content-mapper`, does, but it reports errors inside Starlight's own components.
- **Don't give `starlight-page-actions` a `baseUrl`.** It would overwrite the `llms.txt` that `starlight-llms-txt` writes.
- **Update `privacy.mdx`** when an app or the site starts sending or storing anything new.
