import type { MetadataRoute } from "next";
import { DOC_PAGES, lastModified, SITE_CONTENT_DATE } from "@/lib/docs";
import { DOCUMENTED_PACKAGES, PACKAGES, REGISTRY_DATE, isoDay, latestVersion, packageDocsPath, packagePath } from "@/lib/orchard";
import { absoluteUrl } from "@/lib/site";

// Rendered once at build time into out/sitemap.xml (output: "export"). It
// lists the pages only: the Markdown copies, llms.txt and llms-full.txt are
// for language models, not search results.
export const dynamic = "force-static";

const priority = (path: string) => {
  if (path === "/docs/" || path === "/docs/tour/" || path === "/docs/install/") return 0.9;
  if (/^\/docs\/(language|stdlib|reference|learn|cookbook|python)\/$/.test(path) || path.startsWith("/docs/tour/")) return 0.8;
  return 0.7;
};

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: absoluteUrl("/"), lastModified: SITE_CONTENT_DATE, changeFrequency: "weekly", priority: 1 },
    ...DOC_PAGES.map((page) => ({
      url: absoluteUrl(page.path),
      lastModified: lastModified(page),
      changeFrequency: "weekly" as const,
      priority: priority(page.path),
    })),
    { url: absoluteUrl("/playground/"), lastModified: SITE_CONTENT_DATE, changeFrequency: "monthly", priority: 0.5 },
    // Orchard: the package list, and a page per package (none if the
    // registry couldn't be read at build time).
    { url: absoluteUrl("/packages/"), lastModified: REGISTRY_DATE ?? SITE_CONTENT_DATE, changeFrequency: "daily", priority: 0.6 },
    ...PACKAGES.map((pkg) => ({
      url: absoluteUrl(packagePath(pkg.name)),
      lastModified: isoDay(latestVersion(pkg)?.published ?? "") ?? REGISTRY_DATE ?? SITE_CONTENT_DATE,
      changeFrequency: "weekly" as const,
      priority: 0.5,
    })),
    ...DOCUMENTED_PACKAGES.map((pkg) => ({
      url: absoluteUrl(packageDocsPath(pkg.name)),
      lastModified: isoDay(latestVersion(pkg)?.published ?? "") ?? REGISTRY_DATE ?? SITE_CONTENT_DATE,
      changeFrequency: "weekly" as const,
      priority: 0.4,
    })),
  ];
}
