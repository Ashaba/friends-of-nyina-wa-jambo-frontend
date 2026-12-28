import { createLogger } from "@/lib/logger";
import type { Video } from "@/types/strapi";

const log = createLogger("youtube");

/**
 * Extracts a YouTube video ID from various URL formats:
 * - https://www.youtube.com/watch?v=VIDEO_ID
 * - https://youtu.be/VIDEO_ID
 * - https://www.youtube.com/embed/VIDEO_ID
 * - https://youtube.com/shorts/VIDEO_ID
 */
export function getYouTubeId(url: string): string | null {
  if (!url) return null;

  const patterns = [
    /(?:youtube\.com\/watch\?(?:[^#]*&)?v=)([a-zA-Z0-9_-]{11})/,
    /(?:youtu\.be\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/live\/)([a-zA-Z0-9_-]{11})/,
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match?.[1]) return match[1];
  }

  return null;
}

/**
 * Returns a YouTube thumbnail URL for a given video URL.
 * Uses maxresdefault with a fallback to hqdefault.
 */
export function getYouTubeThumbnail(
  url: string,
  quality:
    | "maxresdefault"
    | "hqdefault"
    | "mqdefault"
    | "sddefault" = "hqdefault"
): string | null {
  const id = getYouTubeId(url);
  if (!id) return null;
  return `https://img.youtube.com/vi/${id}/${quality}.jpg`;
}

/**
 * Returns a YouTube embed URL for a given video URL.
 */
export function getYouTubeEmbedUrl(url: string): string | null {
  const id = getYouTubeId(url);
  if (!id) return null;
  return `https://www.youtube.com/embed/${id}?rel=0&modestbranding=1`;
}

function decodeXmlEntities(text: string): string {
  return text
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&apos;", "'");
}

function extractXmlTag(block: string, tag: string): string {
  const match = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`));
  return match?.[1] ? decodeXmlEntities(match[1].trim()) : "";
}

function matchCategory(text: string): string | null {
  const normalized = text.toLowerCase();
  if (
    /\b(visionary|visionaries|alphonsine|nathalie|marie claire)\b/.test(
      normalized
    )
  ) {
    return "Visionary Encounters";
  }
  if (
    /\b(testimony|testimonies|conversion|changed my life)\b/.test(normalized)
  ) {
    return "Testimonies";
  }
  if (/\b(rosary|novena|prayer|pray|chaplet|meditation)\b/.test(normalized)) {
    return "Prayers";
  }
  if (/\b(pilgrimage|shrine|journey|visit)\b/.test(normalized)) {
    return "Pilgrimages";
  }
  return null;
}

/**
 * Infers a site video category from a YouTube video's title and description.
 * Title keywords take precedence over description keywords.
 */
export function inferVideoCategory(title: string, description: string): string {
  return matchCategory(title) ?? matchCategory(description) ?? "Apparitions";
}

const YOUTUBE_ID_RE = /^[a-zA-Z0-9_-]{11}$/;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const ALLOWED_THUMBNAIL_HOSTS = new Set(["img.youtube.com", "i.ytimg.com"]);

function parseValidDate(raw: string, videoId: string): string {
  const candidate = raw.slice(0, 10);
  if (ISO_DATE_RE.test(candidate) && !Number.isNaN(Date.parse(candidate))) {
    return candidate;
  }
  log.warn("feed.invalid_date", { videoId });
  return new Date().toISOString().slice(0, 10);
}

function parseSafeThumbnailUrl(
  rawUrl: string | undefined,
  videoId: string
): string {
  if (rawUrl) {
    try {
      const parsed = new URL(decodeXmlEntities(rawUrl));
      if (
        parsed.protocol === "https:" &&
        ALLOWED_THUMBNAIL_HOSTS.has(parsed.hostname)
      ) {
        return parsed.toString();
      }
      log.warn("feed.untrusted_thumbnail", { videoId });
    } catch {
      log.warn("feed.invalid_thumbnail", { videoId });
    }
  }
  return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
}

/**
 * Parses YouTube's public Atom RSS feed XML into Video items.
 */
export function parseYouTubeFeedXml(xml: string): Video[] {
  const entries = xml.match(/<entry>[\s\S]*?<\/entry>/g) ?? [];
  const videos: Video[] = [];

  for (const [index, entry] of entries.entries()) {
    const videoId = extractXmlTag(entry, "yt:videoId");
    const title = extractXmlTag(entry, "title");
    if (!YOUTUBE_ID_RE.test(videoId) || !title) continue;

    const publishedRaw = extractXmlTag(entry, "published");
    const publishedDate = parseValidDate(publishedRaw, videoId);

    const rawDescription = extractXmlTag(entry, "media:description");
    const firstParagraph =
      rawDescription
        .split(/\r?\n\s*\r?\n/)
        .map((p) => p.replace(/\s+/g, " ").trim())
        .find(Boolean) ?? "";

    const thumbMatch = entry.match(/<media:thumbnail[^>]+url="([^"]+)"/);
    const thumbnail = parseSafeThumbnailUrl(thumbMatch?.[1], videoId);

    videos.push({
      id: 100000 + index,
      title,
      youtubeUrl: `https://www.youtube.com/watch?v=${videoId}`,
      description: firstParagraph,
      category: inferVideoCategory(title, rawDescription),
      publishedDate,
      thumbnail,
    });
  }

  return videos;
}

/**
 * Fetches recent uploads from a YouTube channel's public RSS feed.
 * Returns an empty array when channelId is not configured or the request fails.
 */
export async function fetchYouTubeChannelVideos(
  channelId?: string
): Promise<Video[]> {
  const trimmedId = channelId?.trim();
  if (!trimmedId) return [];

  const feedUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(trimmedId)}`;

  try {
    const response = await fetch(feedUrl, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      log.warn("feed.http_error", { status: response.status });
      return [];
    }
    const xml = await response.text();
    return parseYouTubeFeedXml(xml);
  } catch {
    log.warn("feed.network_error");
    return [];
  }
}

/**
 * Merges CMS videos and YouTube RSS videos, deduplicating by YouTube video ID
 * (CMS metadata takes precedence) and sorting newest first.
 */
export function mergeVideos(
  cmsVideos: Video[] | null,
  youtubeVideos: Video[]
): Video[] | null {
  const cms = cmsVideos ?? [];
  if (cms.length === 0 && youtubeVideos.length === 0) return null;

  const seenIds = new Set<string>();
  const merged: Video[] = [];

  for (const video of cms) {
    const ytId = getYouTubeId(video.youtubeUrl);
    if (ytId) seenIds.add(ytId);
    merged.push(video);
  }

  for (const video of youtubeVideos) {
    const ytId = getYouTubeId(video.youtubeUrl);
    if (ytId && seenIds.has(ytId)) continue;
    if (ytId) seenIds.add(ytId);
    merged.push(video);
  }

  return merged.sort((a, b) => b.publishedDate.localeCompare(a.publishedDate));
}
