# garox.org

My personal site: an old Mac desktop in the browser. Folders, windows, posts, thoughts, and
what I'm listening to on Spotify. Live at [garox.org](https://garox.org).

Built with Next.js 16 (App Router, Cache Components), React 19, MDX, Tailwind CSS 4 and
[nuqs](https://nuqs.dev). Deployed on Vercel.

## Running it

Needs [Bun](https://bun.sh) and Node 22+.

```sh
bun install
bun run dev      # http://localhost:3000
```

| Script                  | What it does                                        |
| ----------------------- | --------------------------------------------------- |
| `bun run dev`           | Dev server                                          |
| `bun run build`         | Production build (also prerenders every page)       |
| `bun run check`         | oxfmt check + type-aware oxlint. Run before commits |
| `bun run fmt`           | Format everything with oxfmt                        |
| `bun run spotify:token` | Get a Spotify refresh token for Now Playing         |

## How it works

Everything on the desktop is a node in a small virtual file system
([`desktop/fs.ts`](desktop/fs.ts)), and **every node's path is its URL**:

- `/` is the bare desktop.
- `/posts/hello-my-friend`, `/now-playing`, `/projects`… show that node fullscreen on top of
  the desktop.
- `?w=thoughts,posts` lists the windows open on the desktop, back to front.

So any window or fullscreen view is a shareable link. The desktop lives in the root layout and
persists across navigations; pages are just whatever's fullscreen.

```
app/
  layout.tsx            the desktop shell (persists across pages)
  [...path]/            fullscreen pages for folders, text files and apps
  og/[...path]/         link-preview images for those pages
  posts/ thoughts/      MDX collections, one folder per entry
  y-collection/ game-museum/
  api/now-playing/      current Spotify track
apps/                   what renders inside a window (Finder, SimpleText, Reader, ...)
desktop/                window manager, menu bar, icons, file system, app registry
lib/                    collection loading, OG images, Spotify client, the rune
scripts/                spotify-token.mts
```

Node types: `folder`, `text`, `document` (an MDX entry), `app`, `link` (leaves the site) and
`alias` (opens another node). Which app opens which node is in
[`desktop/registry.ts`](desktop/registry.ts).

## Writing a post (or thought, or anything in a collection)

Collections are `posts`, `thoughts`, `y-collection` and `game-museum`. Each entry is a folder
with a `page.mdx` and an `opengraph-image.tsx`. They're picked up automatically at build time,
newest first:

```mdx
// app/thoughts/some-idea/page.mdx
export const metadata = {
title: "Some idea",
description: "One line for the listing and link previews.",
};

export const published = "2026-12-03";

The text goes here.
```

```tsx
// app/thoughts/some-idea/opengraph-image.tsx
import { entryImage } from "@/lib/og";
import { metadata, published } from "./page.mdx";

export { contentType, size } from "@/lib/og";
export const alt = metadata.title;

export default function Image() {
  return entryImage("Thoughts", metadata, published);
}
```

The build fails if an entry is missing its `opengraph-image.tsx`.

To add a whole new collection, add it to `COLLECTIONS` and to the desktop in
[`desktop/fs.ts`](desktop/fs.ts), and give it an `app/<collection>/template.tsx`.

## Now Playing (Spotify)

The Now Playing app reads the current (or last played) track from the Spotify Web API. Without
credentials it just shows nothing playing.

1. Create an app at the [Spotify dashboard](https://developer.spotify.com/dashboard) with the
   redirect URI `http://127.0.0.1:8888/callback`.
2. Put `SPOTIFY_CLIENT_ID` and `SPOTIFY_CLIENT_SECRET` in `.env`.
3. Run `bun run spotify:token`, open the printed URL and approve.
4. Add the printed `SPOTIFY_REFRESH_TOKEN` to `.env` and to the Vercel project.

## Contributing

It's my personal page, so not really. But commits and PR titles follow
[Conventional Commits](https://www.conventionalcommits.org), and `bun run check` and
`bun run build` should pass before anything lands.
