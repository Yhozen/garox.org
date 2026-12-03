import { connection } from "next/server";
import { nowPlayingCard } from "@/lib/now-playing-card";
import { getNowPlaying } from "@/lib/spotify";

/** Same as the JSON route: the CDN answers for a few seconds, whoever asks. */
const CACHE = "public, s-maxage=15, stale-while-revalidate=45";

/** An SVG shown as an image can't fetch the cover itself, so inline it. */
async function inline(url: string | null): Promise<string | null> {
  if (!url) return null;
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    const type = response.headers.get("content-type") ?? "image/jpeg";
    return `data:${type};base64,${Buffer.from(await response.arrayBuffer()).toString("base64")}`;
  } catch {
    return null;
  }
}

/** Now Playing as an SVG, for my GitHub profile README. */
export async function GET() {
  await connection();
  try {
    const track = await getNowPlaying();
    return new Response(nowPlayingCard(track, await inline(track?.cover ?? null)), {
      headers: { "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": CACHE },
    });
  } catch (error) {
    console.error(error);
    return new Response(null, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
