// Orchard, Plumlang's package registry (plumlang/registry), for the
// /packages/ pages.
//
// scripts/sync-orchard.mjs reads the registry into content/orchard.json
// before every build (npm's prebuild): from GitHub, else from a ../registry
// checkout. The file is build output, not tracked; without it the site
// builds with no packages.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { TOOL_PAGES } from "@/lib/docs";

export const ORCHARD_REPO_URL = "https://github.com/plumlang/registry";
export const ORCHARD_RAW_URL = "https://raw.githubusercontent.com/plumlang/registry/main";
export const PUBLISH_URL = `${ORCHARD_REPO_URL}#publishing-a-package`;

/** The Orchard guide on this site (docs/orchard.md), if the docs snapshot has it. */
export const ORCHARD_GUIDE = TOOL_PAGES.find((page) => page.slug.at(-1) === "orchard")?.path;

export type PackageVersion = {
  version: string;
  sha256: string;
  dependencies: Record<string, string>;
  /** The Plumlang versions it supports, like ">=2.1". */
  plum: string;
  /** ISO 8601, UTC. */
  published: string;
  yanked: boolean;
  /** The git tag it was built from, if the registry recorded it. */
  tag?: string;
};

export type OrchardPackage = {
  name: string;
  description: string;
  /** https://github.com/OWNER/REPO, or "" if the index has none. */
  repository: string;
  /** The package's directory in its repository, like "slugify", if it isn't at the top. */
  directory?: string;
  /** GitHub logins. */
  owners: string[];
  keywords: string[];
  /** The newest version that isn't yanked (the newest, if all are). */
  latest: string;
  /** Every version is yanked. */
  yanked: boolean;
  license?: string;
  /** README.md from the latest version's bundle. */
  readme?: string;
  /** The latest version's API docs, if the registry has them. */
  docs?: PackageDocs;
  /** Newest first. */
  versions: PackageVersion[];
};

/** One item of a package's API docs: plum doc's JSON (format 1), trimmed by scripts/sync-orchard.mjs. */
export type DocItem = {
  kind: "function" | "tree" | "trait" | "kind" | "constant" | "field" | "method" | "case";
  name: string;
  /** Unique in its module: "Money.add" for a method. */
  id: string;
  /** As written, on one line, without the keyword: "add(other: Money) -> Money". */
  signature: string;
  /** With the keyword: "branch add(other: Money) -> Money". */
  declaration: string;
  /** The doc comment's Markdown; "" without one. */
  doc: string;
  /** Fields, methods and cases. */
  members: DocItem[];
};

/** A package's API docs, of its latest version (docs/NAME/VERSION.json in the registry). */
export type PackageDocs = {
  version: string;
  modules: { name: string; doc: string; items: DocItem[] }[];
};

/** What the search on /packages/ needs of each package. */
export type PackageSummary = Pick<OrchardPackage, "name" | "description" | "keywords" | "latest" | "yanked"> & {
  published: string;
};

function load(): OrchardPackage[] {
  const file = join(process.cwd(), "content", "orchard.json");
  if (!existsSync(file)) return [];
  try {
    const data = JSON.parse(readFileSync(file, "utf8")) as { packages?: OrchardPackage[] };
    return Array.isArray(data.packages) ? data.packages : [];
  } catch {
    return [];
  }
}

export const PACKAGES: OrchardPackage[] = load();

const byName = new Map(PACKAGES.map((pkg) => [pkg.name, pkg]));

export const getPackage = (name: string) => byName.get(name);

export const latestVersion = (pkg: OrchardPackage) => pkg.versions.find((v) => v.version === pkg.latest) ?? pkg.versions[0];

export const summarizePackage = (pkg: OrchardPackage): PackageSummary => ({
  name: pkg.name,
  description: pkg.description,
  keywords: pkg.keywords,
  latest: pkg.latest,
  yanked: pkg.yanked,
  published: latestVersion(pkg)?.published ?? "",
});

/**
 * Where the package's source is: its directory at the tag of its latest
 * version (https://github.com/OWNER/REPO/tree/TAG/DIR) for a package in a
 * repository that holds several, else the repository.
 */
export function sourceUrl(pkg: OrchardPackage): string {
  if (!pkg.repository || !pkg.directory) return pkg.repository;
  const ref = latestVersion(pkg)?.tag ?? "HEAD";
  return `${pkg.repository.replace(/\/+$/, "")}/tree/${ref}/${pkg.directory}`;
}

/** "https://github.com/OWNER/REPO" (and its directory) as "OWNER/REPO/DIR". */
export const sourceLabel = (pkg: OrchardPackage) =>
  [pkg.repository.replace(/^https:\/\/github\.com\//, "").replace(/\/+$/, ""), pkg.directory].filter(Boolean).join("/");

/** The page of a package. */
export const packagePath = (name: string) => `/packages/${name}/`;

/** The page of a package's API docs. */
export const packageDocsPath = (name: string) => `/packages/${name}/docs/`;

/** The packages whose latest version has API docs. */
export const DOCUMENTED_PACKAGES = PACKAGES.filter((pkg) => pkg.docs && pkg.docs.modules.length > 0);

/** In code a `-` is written `_`: `seed hello_orchard`. */
export const seedName = (name: string) => name.replace(/-/g, "_");

/** "2026-11-16T08:28:11Z" -> "16 Nov 2026"; "" if it isn't a date. */
export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (!iso || Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

/** YYYY-MM-DD, for the sitemap; undefined if it isn't a date. */
export const isoDay = (iso: string) => (/^\d{4}-\d{2}-\d{2}/.test(iso) ? iso.slice(0, 10) : undefined);

/** The newest publish date in the registry, YYYY-MM-DD. */
export const REGISTRY_DATE: string | undefined =
  PACKAGES.flatMap((pkg) => pkg.versions.map((v) => isoDay(v.published) ?? ""))
    .sort()
    .pop() || undefined;
