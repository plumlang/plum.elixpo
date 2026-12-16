import Link from "next/link";
import { Menu } from "lucide-react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { MoreMenu, type MoreGroup } from "@/components/more-menu";
import {
  AGENTS_PAGE,
  BENCHMARKS_PAGE,
  COOKBOOK_PAGES,
  ERRORS_PAGE,
  FAQ_PAGE,
  LANGUAGE_INDEX,
  LEARN_PAGES,
  PYTHON_PAGE,
  REFERENCE_PAGE,
  TOOL_PAGES,
} from "@/lib/docs";
import { DISCORD_URL, DISCUSSIONS_URL, EXAMPLES_URL, LLMS_TXT_PATH, PRIMARY_NAV, REPO_URL, ROADMAP_URL } from "@/lib/site";

/** Every page the main navigation doesn't show, for the "More" menu. */
const MORE: MoreGroup[] = [
  {
    title: "Learn",
    links: [
      { href: LEARN_PAGES[0].path, label: "Learn Plumlang" },
      { href: COOKBOOK_PAGES[0].path, label: "Cookbook" },
      { href: PYTHON_PAGE.path, label: "For Python developers" },
      { href: LANGUAGE_INDEX.path, label: "Language reference" },
      ...(REFERENCE_PAGE ? [{ href: REFERENCE_PAGE.path, label: "The language on one page" }] : []),
      { href: ERRORS_PAGE.path, label: "Error codes" },
      { href: FAQ_PAGE.path, label: "FAQ" },
    ],
  },
  {
    title: "Tools",
    links: [
      ...TOOL_PAGES.map((page) => ({ href: page.path, label: page.navTitle })),
      { href: "/docs/ecosystem/", label: "Editors and packages" },
    ],
  },
  {
    title: "Project",
    links: [
      { href: AGENTS_PAGE.path, label: "For coding agents" },
      { href: LLMS_TXT_PATH, label: "llms.txt", external: true },
      { href: ROADMAP_URL, label: "Roadmap", external: true },
      { href: BENCHMARKS_PAGE.path, label: "Benchmarks" },
      { href: EXAMPLES_URL, label: "Examples", external: true },
      { href: DISCUSSIONS_URL, label: "Discussions", external: true },
      { href: DISCORD_URL, label: "Discord", external: true },
      { href: `${REPO_URL}/blob/main/CHANGELOG.md`, label: "Changelog", external: true },
    ],
  },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 px-3 pt-3 sm:px-4">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:text-primary-foreground"
      >
        Skip to content
      </a>
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-6 rounded-full border bg-background/85 pl-4 pr-2 shadow-[0_12px_40px_rgb(20_32_24/0.07)] backdrop-blur-md supports-[backdrop-filter]:bg-background/75">
        <Logo />
        <nav aria-label="Main" className="hidden items-center gap-0.5 text-[0.8rem] font-medium md:flex">
          {PRIMARY_NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-full px-3 py-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              {item.label}
            </Link>
          ))}
          <MoreMenu groups={MORE} />
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <ThemeToggle />
          <a
            href={REPO_URL}
            className="hidden h-9 items-center rounded-full bg-foreground px-4 text-[0.8rem] font-medium text-background transition-opacity hover:opacity-85 sm:inline-flex"
          >
            GitHub
          </a>
          <details className="group relative md:hidden">
            <summary
              className="inline-flex size-9 cursor-pointer list-none items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground [&::-webkit-details-marker]:hidden"
              aria-label="Menu"
            >
              <Menu className="size-4" aria-hidden="true" />
            </summary>
            <nav
              aria-label="Main"
              className="absolute right-0 top-12 flex max-h-[75vh] w-60 flex-col overflow-y-auto rounded-2xl border bg-popover p-1.5 text-sm shadow-lg"
            >
              {PRIMARY_NAV.map((item) => (
                <Link key={item.href} href={item.href} className="rounded-xl px-3 py-2 hover:bg-muted">
                  {item.label}
                </Link>
              ))}
              <a href={REPO_URL} className="rounded-xl px-3 py-2 hover:bg-muted">
                GitHub
              </a>
              {MORE.map((group) => (
                <div key={group.title} className="mt-1 border-t pt-1">
                  <p className="px-3 pb-0.5 pt-1.5 font-mono text-[0.62rem] uppercase tracking-[0.14em] text-primary">{group.title}</p>
                  {group.links.map((link) =>
                    link.external ? (
                      <a key={link.href} href={link.href} className="rounded-xl px-3 py-1.5 text-muted-foreground hover:bg-muted">
                        {link.label}
                      </a>
                    ) : (
                      <Link key={link.href} href={link.href} className="rounded-xl px-3 py-1.5 text-muted-foreground hover:bg-muted">
                        {link.label}
                      </Link>
                    ),
                  )}
                </div>
              ))}
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
