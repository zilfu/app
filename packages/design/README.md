# @zilfu/design

Zilfu's design system: the components, design tokens and global styles that the Zilfu app and landing site use, with a Storybook to browse them.

## What's inside

- `src/components`: React components built on Radix, cmdk, react-day-picker, recharts and sonner, styled with Tailwind CSS v4.
- `src/styles.css`: the design tokens (colors in light and dark, chart colors, radius, the Outfit font) and the base styles.
- `src/lib`: the `cn` class helper and the date range helpers.
- `stories`: the Storybook. An introduction, Foundations pages for colors, typography, radius and elevation, and a page for every component.
- `stories/CONVENTIONS.md`: the rules behind the components (surfaces, radius, elevation, type weights, state styling) and how stories are written.

## Build

The package is built like a standalone library, and the app and landing site use the build, not the source. [Vite+](https://viteplus.dev) builds it with `vp pack`, configured in `vite.config.ts`.

```sh
pnpm --filter @zilfu/design build   # dist/: one ES module, type declarations and a source map per file, plus styles.css
pnpm --filter @zilfu/design dev     # rebuilds on every change
```

The app and landing site build the package before their own `dev`, `build`, `typecheck` and `test` scripts. `composer dev` in `app/` also runs the watcher, so component changes reach the app while you work.

## Storybook

```sh
pnpm --filter @zilfu/design storybook        # http://localhost:6006
pnpm --filter @zilfu/design build-storybook  # static build in storybook-static/
```

Use the paintbrush button in the Storybook toolbar to switch between the light and dark themes.

Each release publishes the static Storybook as `ghcr.io/zilfu/design` ([`Dockerfile`](Dockerfile), served by Caddy on port 8080), deployed to design.zilfu.app.

## Using the package

Import components by path, for example `@zilfu/design/button`. In the main CSS file, import Tailwind and then the styles. The stylesheet points Tailwind at the built components, so their classes are generated without a `@source` line:

```css
@import "tailwindcss";
@import "@zilfu/design/styles.css";
```
