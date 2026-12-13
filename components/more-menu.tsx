"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

export type MoreLink = { href: string; label: string; external?: boolean };
export type MoreGroup = { title: string; links: MoreLink[] };

const linkClass = "block rounded-lg px-2.5 py-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground";

function MoreItem({ link, onPick }: { link: MoreLink; onPick: () => void }) {
  return link.external ? (
    <a href={link.href} className={linkClass} onClick={onPick}>
      {link.label}
    </a>
  ) : (
    <Link href={link.href} className={linkClass} onClick={onPick}>
      {link.label}
    </Link>
  );
}

/** "More" in the header: every other page of the site, grouped. Closes on a pick, outside click or Escape. */
export function MoreMenu({ groups }: { groups: MoreGroup[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground"
      >
        More
        <ChevronDown className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {open && (
        <div className="absolute left-1/2 top-11 z-50 w-[min(44rem,calc(100vw-2rem))] -translate-x-1/2 rounded-2xl border bg-popover p-3 text-[0.8rem] shadow-lg">
          <div className="grid gap-3 sm:grid-cols-3">
            {groups.map((group) => (
              <div key={group.title}>
                <p className="px-2.5 pb-1 font-mono text-[0.65rem] uppercase tracking-[0.14em] text-primary">{group.title}</p>
                {group.links.map((link) => (
                  <MoreItem key={link.href} link={link} onPick={() => setOpen(false)} />
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
