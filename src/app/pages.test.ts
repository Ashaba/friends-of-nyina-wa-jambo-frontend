import { readdirSync } from "node:fs";
import { basename, dirname } from "node:path";
import type { Metadata } from "next";
import { siteName } from "@/lib/site";
import sitemap from "./sitemap";

const pages = readdirSync(__dirname, { recursive: true, encoding: "utf8" })
  .filter((file) => basename(file) === "page.tsx")
  .map((file) => ({
    file,
    path: dirname(file) === "." ? "/" : `/${dirname(file)}`,
  }));

describe("pages", () => {
  it("are all listed in the sitemap (unless noindex), so new pages are not left out", async () => {
    const sitemapPaths = sitemap().map((entry) => new URL(entry.url).pathname);
    const indexablePaths: string[] = [];
    for (const { file, path } of pages) {
      const { metadata }: { metadata: Metadata } = await import(`./${file}`);
      const robots = metadata.robots;
      const isNoIndex =
        typeof robots === "object" && robots !== null && robots.index === false;
      if (!isNoIndex) indexablePaths.push(path);
    }

    expect(sitemapPaths.sort()).toEqual(indexablePaths.sort());
  });

  it("use absolute sitemap URLs on the production domain", () => {
    for (const { url } of sitemap()) {
      expect(url).toMatch(/^https:\/\/www\.friendsofnyinawajambo\.org\//);
    }
  });

  it.each(pages)(
    "$path sets its own route as the canonical URL",
    async ({ file, path }) => {
      const { metadata }: { metadata: Metadata } = await import(`./${file}`);

      expect(metadata.alternates?.canonical).toBe(path);
    }
  );

  it.each(pages)(
    "$path leaves the site name to the title template",
    async ({ file }) => {
      const { metadata }: { metadata: Metadata } = await import(`./${file}`);
      const { title } = metadata;
      const text =
        title && typeof title === "object" && "absolute" in title
          ? title.absolute
          : String(title ?? "");

      expect(text).not.toContain(siteName);
    }
  );
});
