import { RUNE } from "./rune";
import type { NowPlaying } from "./spotify";

/**
 * Now Playing as a picture: a strip of the desktop with the Now Playing
 * window open, for places that only take images (my GitHub profile). It's an
 * SVG, so it stays sharp and the playhead moves, but an SVG shown as an image
 * can't load anything, so the cover comes in as a data URL and the type is
 * whatever the viewer has.
 */
export const CARD = { width: 840, height: 236 };

const escape = (text: string) =>
  text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`).replace(/\p{Cc}/gu, "");

/** SVG text can't truncate itself, so cut by a rough character budget. */
const fit = (text: string, max: number) =>
  escape(text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text);

const clock = (ms: number) => {
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
};

const ago = (iso: string) => {
  const minutes = Math.round((Date.parse(iso) - Date.now()) / 60_000);
  const format = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  if (minutes > -60) return format.format(minutes, "minute");
  if (minutes > -60 * 24) return format.format(Math.round(minutes / 60), "hour");
  return format.format(Math.round(minutes / 60 / 24), "day");
};

/** The 4×4 Bayer matrix; blended over the cover, it turns a threshold into a dither. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const CELL = 1;

const bayer = BAYER.map((level, i) => {
  const gray = Math.round(((level + 0.5) / 16) * 255);
  const [x, y] = [(i % 4) * CELL, Math.floor(i / 4) * CELL];
  return `<rect x="${x}" y="${y}" width="${CELL}" height="${CELL}" fill="rgb(${gray},${gray},${gray})"/>`;
}).join("");

const rune = (x: number, y: number, size: number) =>
  `<g transform="translate(${x} ${y}) scale(${size / 100})" stroke="#000" stroke-width="7" stroke-linecap="round">${RUNE.map(
    ({ end, dot }) =>
      `<line x1="50" y1="50" x2="${end.x}" y2="${end.y}"/><circle cx="${dot.x}" cy="${dot.y}" r="7.5" fill="#000" stroke="none"/>`,
  ).join("")}</g>`;

const FOLDER = `<path d="M5 10h30v25H5z"/><path d="M10 5h20v5H10z"/>`;
const MAC = `<rect x="4" y="8" width="32" height="24"/><rect x="8" y="12" width="24" height="16"/>`;

/** A desktop icon: its glyph over a label on a white plate. */
const icon = (cx: number, y: number, glyph: string, label: string) => {
  const width = label.length * 6.4 + 8;
  return `<g transform="translate(${cx - 20} ${y})" fill="#fff" stroke="#000" stroke-width="2">${glyph}</g>
<rect x="${cx - width / 2}" y="${y + 43}" width="${width}" height="14" fill="#fff"/>
<text x="${cx}" y="${y + 54}" text-anchor="middle" font-size="11">${label}</text>`;
};

const WINDOW = { x: 44, y: 44, width: 590, height: 168, title: 19 };
const COVER = 116;

function body(track: NowPlaying | null, cover: string | null) {
  const left = WINDOW.x + 16;
  const top = WINDOW.y + WINDOW.title + 16;
  if (!track) {
    return `<text x="${left}" y="${top + 16}" font-size="14">Ears resting. Nothing on Spotify right now.</text>`;
  }

  const art = cover
    ? `<g filter="url(#threshold)"><image href="${cover}" x="${left}" y="${top}" width="${COVER}" height="${COVER}" preserveAspectRatio="xMidYMid slice" filter="url(#gray)"/><rect x="${left}" y="${top}" width="${COVER}" height="${COVER}" fill="url(#bayer)" opacity="0.5"/></g>`
    : `<rect x="${left}" y="${top}" width="${COVER}" height="${COVER}" fill="url(#halftone)"/>`;

  const x = left + COVER + 18;
  const width = WINDOW.x + WINDOW.width - 18 - x;
  const bottom = top + COVER;

  let status: string;
  if (track.playedAt) {
    status = `<text x="${x}" y="${bottom - 2}" font-size="12">Last played ${escape(ago(track.playedAt))}</text>`;
  } else {
    const done = Math.min(track.progressMs / track.durationMs, 1);
    const remaining = Math.max(track.durationMs - track.progressMs, 0);
    // The playhead keeps moving on its own until the song ends.
    const move = track.isPlaying
      ? `<animate attributeName="width" from="${(width * done).toFixed(1)}" to="${width}" dur="${Math.max(remaining / 1000, 1).toFixed(0)}s" fill="freeze"/>`
      : "";
    const bars = track.isPlaying
      ? [0, 1, 2, 3]
          .map(
            (i) =>
              `<rect x="${x + i * 5}" width="3" y="${bottom - 12}" height="10"><animate attributeName="height" values="3;10;5;8;3" dur="${0.9 + i * 0.17}s" repeatCount="indefinite"/><animate attributeName="y" values="${bottom - 5};${bottom - 12};${bottom - 7};${bottom - 10};${bottom - 5}" dur="${0.9 + i * 0.17}s" repeatCount="indefinite"/></rect>`,
          )
          .join("")
      : `<rect x="${x}" y="${bottom - 12}" width="3" height="10"/><rect x="${x + 6}" y="${bottom - 12}" width="3" height="10"/>`;
    status = `<rect x="${x + 0.5}" y="${bottom - 42.5}" width="${width - 1}" height="10" fill="#fff" stroke="#000"/>
<rect x="${x}" y="${bottom - 43}" width="${(width * done).toFixed(1)}" height="11">${move}</rect>
<text x="${x + width}" y="${bottom - 2}" font-size="12" text-anchor="end">${track.isPlaying ? "" : `${clock(track.progressMs)} / `}${clock(track.durationMs)}</text>
${bars}<text x="${x + (track.isPlaying ? 26 : 16)}" y="${bottom - 2}" font-size="12">${track.isPlaying ? "Now playing" : "Paused"}</text>`;
  }

  return `${art}<rect x="${left - 0.5}" y="${top - 0.5}" width="${COVER + 1}" height="${COVER + 1}" fill="none" stroke="#000"/>
<text x="${x}" y="${top + 16}" font-size="17" font-weight="bold">${fit(track.track, 42)}</text>
<text x="${x}" y="${top + 37}" font-size="14">${fit(track.artist, 56)}</text>
<text x="${x}" y="${top + 55}" font-size="12" fill="#555">${fit(track.album, 64)}</text>
${status}`;
}

export function nowPlayingCard(track: NowPlaying | null, cover: string | null): string {
  const { width, height } = CARD;
  const w = WINDOW;
  const stripes = [0, 1, 2, 3, 4, 5]
    .map((i) => `<rect x="${w.x + 3}" y="${w.y + 4 + i * 2}" width="${w.width - 6}" height="1"/>`)
    .join("");
  const label = track
    ? `${track.playedAt ? "Last played" : "Now playing"}: ${track.track} by ${track.artist}`
    : "Nothing playing";

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escape(label)}" font-family="Chicago, Charcoal, 'Helvetica Neue', Helvetica, Arial, sans-serif" shape-rendering="crispEdges">
<title>${escape(label)}</title>
<defs>
<pattern id="dots" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="1" height="1"/><rect x="4" y="4" width="1" height="1"/></pattern>
<pattern id="halftone" width="2" height="2" patternUnits="userSpaceOnUse"><rect width="2" height="2" fill="#fff"/><rect width="1" height="1"/><rect x="1" y="1" width="1" height="1"/></pattern>
<pattern id="bayer" width="${4 * CELL}" height="${4 * CELL}" patternUnits="userSpaceOnUse">${bayer}</pattern>
<filter id="gray" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncR type="linear" slope="1.2" intercept="-0.1"/><feFuncG type="linear" slope="1.2" intercept="-0.1"/><feFuncB type="linear" slope="1.2" intercept="-0.1"/></feComponentTransfer></filter>
<filter id="threshold" color-interpolation-filters="sRGB"><feComponentTransfer><feFuncR type="discrete" tableValues="0 1"/><feFuncG type="discrete" tableValues="0 1"/><feFuncB type="discrete" tableValues="0 1"/></feComponentTransfer></filter>
<clipPath id="screen"><rect width="${width}" height="${height}" rx="8"/></clipPath>
</defs>
<g clip-path="url(#screen)">
<rect width="${width}" height="${height}" fill="#cecece"/>
<rect width="${width}" height="${height}" fill="url(#dots)"/>
<rect width="${width}" height="22" fill="#fff"/><rect y="22" width="${width}" height="1"/>
${rune(14, 4, 14)}
<text y="16" font-size="12">${["File", "Edit", "View", "Label", "Special"].map((menu, i) => `<tspan x="${42 + [0, 38, 76, 118, 166][i]}">${menu}</tspan>`).join("")}<tspan x="${width - 16}" text-anchor="end">garox.org</tspan></text>
${icon(width - 62, 36, FOLDER, "Thoughts")}
${icon(width - 62, 100, FOLDER, "Posts")}
${icon(width - 62, 164, MAC, "About")}
<rect x="${w.x + 2}" y="${w.y + 2}" width="${w.width + 1}" height="${w.height + 1}"/>
<rect x="${w.x - 0.5}" y="${w.y - 0.5}" width="${w.width + 1}" height="${w.height + 1}" fill="#fff" stroke="#000"/>
${stripes}
<rect x="${w.x}" y="${w.y + w.title}" width="${w.width}" height="1"/>
<rect x="${w.x + 8}" y="${w.y + 3}" width="15" height="13" fill="#fff"/><rect x="${w.x + 10.5}" y="${w.y + 4.5}" width="10" height="10" fill="#fff" stroke="#000"/>
<rect x="${w.x + w.width / 2 - 48}" y="${w.y + 2}" width="96" height="15" fill="#fff"/>
<text x="${w.x + w.width / 2}" y="${w.y + 14}" font-size="12" font-weight="bold" text-anchor="middle">Now Playing</text>
${body(track, cover)}
</g>
<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="8" fill="none" stroke="#000" shape-rendering="auto"/>
</svg>`;
}
