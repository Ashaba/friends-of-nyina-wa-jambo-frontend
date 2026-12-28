import { describe, expect, it, vi, afterEach } from "vitest";
import {
  fetchYouTubeChannelVideos,
  getYouTubeId,
  inferVideoCategory,
  mergeVideos,
  parseYouTubeFeedXml,
} from "./youtube";
import type { Video } from "@/types/strapi";

const sampleFeedXml = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns:media="http://search.yahoo.com/mrss/">
  <entry>
    <yt:videoId>abc123DEF45</yt:videoId>
    <title>Our Lady of Kibeho: Africa&apos;s Only Church-Approved Apparition</title>
    <published>2026-12-28T15:00:00+00:00</published>
    <media:group>
      <media:thumbnail url="https://i.ytimg.com/vi/abc123DEF45/hqdefault.jpg" />
      <media:description>In November 1981, Mary appeared in Kibeho, Rwanda.

Read more at friendsofnyinawajambo.org</media:description>
    </media:group>
  </entry>
  <entry>
    <yt:videoId>xyz987UVW12</yt:videoId>
    <title>The Rosary of the Seven Sorrows &amp; Meditation</title>
    <published>2026-12-20T12:00:00+00:00</published>
    <media:group>
      <media:description>Pray the full Rosary of the Seven Sorrows.</media:description>
    </media:group>
  </entry>
</feed>`;

afterEach(() => {
  vi.restoreAllMocks();
});

describe("parseYouTubeFeedXml", () => {
  it("parses entries, decodes XML entities, and extracts first paragraph", () => {
    const videos = parseYouTubeFeedXml(sampleFeedXml);
    expect(videos).toHaveLength(2);
    expect(videos[0]).toMatchObject({
      title: "Our Lady of Kibeho: Africa's Only Church-Approved Apparition",
      youtubeUrl: "https://www.youtube.com/watch?v=abc123DEF45",
      description: "In November 1981, Mary appeared in Kibeho, Rwanda.",
      category: "Apparitions",
      publishedDate: "2026-12-28",
      thumbnail: "https://i.ytimg.com/vi/abc123DEF45/hqdefault.jpg",
    });
    expect(videos[1]).toMatchObject({
      title: "The Rosary of the Seven Sorrows & Meditation",
      category: "Prayers",
      publishedDate: "2026-12-20",
      thumbnail: "https://img.youtube.com/vi/xyz987UVW12/hqdefault.jpg",
    });
  });
});

describe("inferVideoCategory", () => {
  it("maps keywords to site categories and prioritizes title over description", () => {
    expect(inferVideoCategory("Guided Rosary", "")).toBe("Prayers");
    expect(inferVideoCategory("Pilgrimage to Kibeho", "")).toBe("Pilgrimages");
    expect(inferVideoCategory("My Testimony of Conversion", "")).toBe(
      "Testimonies"
    );
    expect(
      inferVideoCategory("Interview: My Testimony of Conversion", "")
    ).toBe("Testimonies");
    expect(
      inferVideoCategory(
        "Interview with Nathalie Mukamazimpaka",
        "Nathalie discusses daily prayer and the Rosary."
      )
    ).toBe("Visionary Encounters");
    expect(inferVideoCategory("Our Lady of Fatima", "1917 message")).toBe(
      "Apparitions"
    );
  });
});

describe("getYouTubeId", () => {
  it("handles /live/ URLs and watch URLs where v is not the first parameter", () => {
    expect(getYouTubeId("https://www.youtube.com/live/abc123DEF45")).toBe(
      "abc123DEF45"
    );
    expect(
      getYouTubeId("https://www.youtube.com/watch?feature=share&v=abc123DEF45")
    ).toBe("abc123DEF45");
  });
});

describe("parseYouTubeFeedXml validation", () => {
  it("falls back safely on invalid dates and rejects untrusted thumbnail hosts or bad IDs", () => {
    const malformedXml = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns:media="http://search.yahoo.com/mrss/">
  <entry>
    <yt:videoId>bad-id</yt:videoId>
    <title>Should be skipped</title>
  </entry>
  <entry>
    <yt:videoId>abc123DEF45</yt:videoId>
    <title>Valid Video</title>
    <published>not-a-date</published>
    <media:group>
      <media:thumbnail url="https://evil.example/thumb.jpg" />
      <media:description>Summary</media:description>
    </media:group>
  </entry>
</feed>`;
    const videos = parseYouTubeFeedXml(malformedXml);
    expect(videos).toHaveLength(1);
    expect(videos[0].publishedDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(Number.isNaN(Date.parse(videos[0].publishedDate))).toBe(false);
    expect(videos[0].thumbnail).toBe(
      "https://img.youtube.com/vi/abc123DEF45/hqdefault.jpg"
    );
  });
});

describe("mergeVideos", () => {
  it("deduplicates by YouTube ID with CMS taking precedence and sorts newest first", () => {
    const cmsVideos: Video[] = [
      {
        id: 1,
        title: "Curated Kibeho Title",
        youtubeUrl: "https://youtu.be/abc123DEF45",
        description: "CMS description",
        category: "Pilgrimages",
        publishedDate: "2026-12-25",
      },
    ];
    const ytVideos = parseYouTubeFeedXml(sampleFeedXml);
    const merged = mergeVideos(cmsVideos, ytVideos);

    expect(merged).toHaveLength(2);
    expect(merged?.[0].title).toBe("Curated Kibeho Title");
    expect(merged?.[1].youtubeUrl).toBe(
      "https://www.youtube.com/watch?v=xyz987UVW12"
    );
  });

  it("returns null when both sources are empty", () => {
    expect(mergeVideos(null, [])).toBeNull();
    expect(mergeVideos([], [])).toBeNull();
  });
});

describe("fetchYouTubeChannelVideos", () => {
  it("returns empty array when channelId is missing", async () => {
    expect(await fetchYouTubeChannelVideos(undefined)).toEqual([]);
    expect(await fetchYouTubeChannelVideos("   ")).toEqual([]);
  });

  it("fetches and parses YouTube RSS feed", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        text: async () => sampleFeedXml,
      })
    );
    const videos = await fetchYouTubeChannelVideos("UCtestChannel123");
    expect(videos).toHaveLength(2);
    expect(videos[0].youtubeUrl).toBe(
      "https://www.youtube.com/watch?v=abc123DEF45"
    );
  });
});
