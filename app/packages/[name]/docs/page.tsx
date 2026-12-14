import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { CodeBlock } from "@/components/code-block";
import { JsonLd } from "@/components/json-ld";
import { NextLink } from "@/components/next-link";
import { renderMarkdown } from "@/lib/markdown";
import {
  DOCUMENTED_PACKAGES,
  type DocItem,
  type OrchardPackage,
  getPackage,
  packageDocsPath,
  packagePath,
  seedName,
} from "@/lib/orchard";
import { breadcrumbList, pageMetadata } from "@/lib/seo";
import { absoluteUrl } from "@/lib/site";

// A package's API docs, from its doc comments: the JSON `plum doc` made of
// its latest version when the registry published it (docs/NAME/VERSION.json
// there, read into content/orchard.json by scripts/sync-orchard.mjs).
export const dynamicParams = false;

// As on the package page: with no documented package, "_" stands in, a
// noindex page that the sitemap leaves out.
const PLACEHOLDER = "_";

type Props = { params: Promise<{ name: string }> };

export function generateStaticParams() {
  return DOCUMENTED_PACKAGES.length > 0 ? DOCUMENTED_PACKAGES.map((pkg) => ({ name: pkg.name })) : [{ name: PLACEHOLDER }];
}

const documented = (name: string): OrchardPackage | undefined => {
  const pkg = getPackage(name);
  return pkg?.docs && pkg.docs.modules.length > 0 ? pkg : undefined;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { name } = await params;
  const pkg = documented(name);
  if (!pkg) return { title: "No API docs", description: "No package had API docs when this site was built.", robots: { index: false } };
  return pageMetadata({
    title: `${pkg.name} API · Packages`,
    description: `The API of the Plumlang package ${pkg.name} ${pkg.docs!.version}: every public function, tree, trait, kind and constant, with its signature and doc comment.`,
    path: packageDocsPath(pkg.name),
  });
}

/** Doc comments link only to the web and to mail; anything else stays text. */
const docHtml = (markdown: string, shift: number) =>
  renderMarkdown(markdown, {
    shift,
    resolveLink: (href) => (/^(https?:|mailto:)/i.test(href) ? href : null),
    resolveImage: () => null,
  }).html;

/** The anchor of an item: unique on the page, across its modules. */
const anchor = (module: string, id: string) => `${module}--${id}`;

function Item({ module, item, member = false }: { module: string; item: DocItem; member?: boolean }) {
  const Heading = member ? "h4" : "h3";
  return (
    <div id={anchor(module, item.id)} className={member ? "mt-6 scroll-mt-24 border-l pl-4" : "mt-10 scroll-mt-24"}>
      <Heading className={member ? "font-mono text-base font-semibold" : "font-mono text-lg font-semibold"}>
        <a href={`#${anchor(module, item.id)}`} className="hover:text-link">
          {item.id}
        </a>
        <span className="ml-2 align-middle font-mono text-[0.65rem] font-normal uppercase tracking-wide text-muted-foreground">
          {item.kind}
        </span>
      </Heading>
      <CodeBlock code={member ? item.signature : item.declaration || item.signature} />
      {item.doc && <div className="prose-doc" dangerouslySetInnerHTML={{ __html: docHtml(item.doc, member ? 3 : 2) }} />}
      {item.members.map((m) => (
        <Item key={m.id} module={module} item={m} member />
      ))}
    </div>
  );
}

export default async function PackageDocsPage({ params }: Props) {
  const { name } = await params;
  const pkg = documented(name);
  if (!pkg) {
    if (name !== PLACEHOLDER) notFound();
    return (
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-24 sm:px-6">
        <h1 className="text-4xl font-semibold tracking-tight">No API docs</h1>
        <p className="mt-4 text-lg text-muted-foreground">
          No package had API docs when this site was built. See{" "}
          <Link href="/packages/" className="text-link underline underline-offset-4">
            all packages
          </Link>
          .
        </p>
      </main>
    );
  }
  const docs = pkg.docs!;
  const crumbs = [
    { name: "Home", path: "/" },
    { name: "Packages", path: "/packages/" },
    { name: pkg.name, path: packagePath(pkg.name) },
    { name: "API", path: packageDocsPath(pkg.name) },
  ];
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "TechArticle",
        "@id": `${absoluteUrl(packageDocsPath(pkg.name))}#api`,
        headline: `${pkg.name} API`,
        url: absoluteUrl(packageDocsPath(pkg.name)),
        about: { "@id": `${absoluteUrl(packagePath(pkg.name))}#package` },
      },
      breadcrumbList(crumbs),
    ],
  };

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 md:py-16">
      <JsonLd data={structuredData} />
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
          {crumbs.map((crumb, i) => (
            <li key={crumb.path} className="flex items-center gap-1">
              {i > 0 && <ChevronRight className="size-3" aria-hidden="true" />}
              {i === crumbs.length - 1 ? (
                <span aria-current="page">{crumb.name}</span>
              ) : (
                <Link href={crumb.path} className="hover:text-foreground">
                  {crumb.name}
                </Link>
              )}
            </li>
          ))}
        </ol>
      </nav>

      <header className="mt-8 border-b pb-8">
        <p className="font-mono text-[0.68rem] font-medium uppercase tracking-[0.19em] text-primary">Orchard package · API</p>
        <h1 className="mt-3 break-all font-mono text-4xl font-semibold tracking-[-0.03em] sm:text-5xl">
          {pkg.name}
          <span className="ml-3 inline-block translate-y-[-0.5em] rounded-full border px-2.5 py-0.5 align-middle font-mono text-[0.65rem] font-normal tracking-wide text-muted-foreground">
            {docs.version}
          </span>
        </h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted-foreground text-pretty">
          Every public function, tree, trait, kind and constant of <code className="font-mono">seed {seedName(pkg.name)}</code>,
          from the package&apos;s doc comments. Orchard made these pages with <code className="font-mono">plum doc</code> when
          version {docs.version} was published.
        </p>
      </header>

      <div className="mt-10 grid gap-12 lg:grid-cols-[16rem_minmax(0,1fr)]">
        <aside className="min-w-0 lg:sticky lg:top-24 lg:max-h-[calc(100vh-8rem)] lg:self-start lg:overflow-y-auto">
          <nav aria-label="On this page" className="text-sm">
            {docs.modules.map((mod) => (
              <div key={mod.name} className="mb-5">
                <a href={`#${anchor(mod.name, "")}`} className="font-mono font-medium hover:text-link">
                  {mod.name}
                </a>
                <ul className="mt-2 space-y-1 border-l pl-3">
                  {mod.items.map((item) => (
                    <li key={item.id}>
                      <a href={`#${anchor(mod.name, item.id)}`} className="font-mono text-muted-foreground hover:text-foreground">
                        {item.name}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
          <div className="mt-6">
            <NextLink href={packagePath(pkg.name)} variant="outline">
              Back to {pkg.name}
            </NextLink>
          </div>
        </aside>

        <div className="min-w-0">
          {docs.modules.map((mod) => (
            <section key={mod.name} id={anchor(mod.name, "")} aria-labelledby={`${anchor(mod.name, "")}-title`} className="mb-16 scroll-mt-24">
              <h2 id={`${anchor(mod.name, "")}-title`} className="text-2xl font-semibold tracking-tight">
                <code className="font-mono">seed {mod.name}</code>
              </h2>
              {mod.doc && <div className="prose-doc mt-4" dangerouslySetInnerHTML={{ __html: docHtml(mod.doc, 1) }} />}
              {mod.items.length === 0 && <p className="mt-4 text-muted-foreground">Nothing public.</p>}
              {mod.items.map((item) => (
                <Item key={item.id} module={mod.name} item={item} />
              ))}
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
