// Hidden "linktree" page at /links: promo, services and contact buttons from src/content/links.ts.
// It isn't linked from the rest of the site.

import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowUpRight,
  Brain,
  ClipboardList,
  Globe,
  Lock,
  Mail,
  Rocket,
  ScanEye,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { copyrightYear, profile, siteUrl } from "@/content/profile";
import {
  linkSections,
  promo,
  type LinkColor,
  type LinkIcon,
  type LinkItem,
} from "@/content/links";
import { Logo } from "@/components/Logo";

export const metadata: Metadata = {
  title: "Links",
  description: `${profile.displayName} — services, promos and contact.`,
};

const icons: Record<LinkIcon, LucideIcon> = {
  form: ClipboardList,
  mail: Mail,
  ai: Brain,
  vision: ScanEye,
  globe: Globe,
  rocket: Rocket,
};

const tileColors: Record<LinkColor, string> = {
  forms: "bg-[#673ab7] text-white",
  navy: "bg-[#142f74] text-white",
  light: "bg-[#8fb0ff] text-[#07080b]",
  ink: "border border-line bg-surface text-fg",
};

const siteHost = siteUrl.replace(/^https?:\/\//, "");

export default function LinksPage() {
  return (
    <main className="bg-hero relative min-h-dvh overflow-hidden px-4 py-12 sm:py-16">
      <div className="relative mx-auto w-full max-w-[28rem]">
        <header className="text-center">
          <Logo className="mx-auto size-20 rounded-full dark:ring-1 dark:ring-white/25" title={profile.displayName} />
          <h1 className="mt-4 text-xl font-semibold tracking-tight">{profile.displayName}</h1>
          <p className="mt-1 text-sm text-muted">{profile.role} · Computer Vision</p>
        </header>

        {linkSections.map((section) => (
          <section key={section.id} aria-labelledby={`links-${section.id}`} className="mt-10">
            <h2
              id={`links-${section.id}`}
              className="mb-3 flex items-center gap-3 text-xs font-medium uppercase tracking-[0.2em] text-muted after:h-px after:flex-1 after:bg-line"
            >
              {section.label}
            </h2>

            {/* promo: one big card; grid and list: smaller tiles (locked ones can't be clicked) */}
            {section.layout === "promo" ? (
              section.items.map((item) => <PromoCard key={item.title} item={item} />)
            ) : (
              <div className={section.layout === "grid" ? "grid grid-cols-2 gap-3" : "grid gap-3"}>
                {section.items.map((item) =>
                  item.locked ? (
                    <LockedTile key={item.title} item={item} />
                  ) : (
                    <Tile key={item.title} item={item} wide={section.layout === "list"} />
                  ),
                )}
              </div>
            )}
          </section>
        ))}

        <footer className="mt-14 flex flex-col items-center gap-2 text-center text-xs text-muted">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/60 px-4 py-2 text-sm text-fg backdrop-blur transition-colors hover:border-fg"
          >
            <Logo className="size-5" />
            {siteHost}
            <ArrowUpRight className="size-3.5" />
          </Link>
          <p>© {copyrightYear} {profile.fullName}</p>
        </footer>
      </div>
    </main>
  );
}

/** Opens web links in a new tab; mailto: links stay in place. */
function external(url: string) {
  return url.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {};
}

/** The big, eye-catching promo card with a slowly rotating glowing border. */
function PromoCard({ item }: { item: LinkItem }) {
  const Icon = icons[item.icon];
  return (
    <a
      href={item.url}
      {...external(item.url ?? "")}
      className="group relative block overflow-hidden rounded-[1.75rem] p-[2px] shadow-[0_20px_60px_-20px_rgb(103_58_183/0.6)] transition-transform duration-300 hover:-translate-y-1"
    >
      {/* rotating gradient border */}
      <span
        aria-hidden
        className="absolute left-1/2 top-1/2 aspect-square w-[220%] -translate-x-1/2 -translate-y-1/2"
      >
        <span className="block size-full animate-border-spin bg-[conic-gradient(from_0deg,#8fb0ff,#673ab7,#ff9bd2,#8fb0ff,#673ab7,#8fb0ff)]" />
      </span>

      <span className="relative block rounded-[calc(1.75rem-2px)] bg-[linear-gradient(145deg,#4a2a9a,#673ab7_45%,#142f74)] p-6 text-white">
        {/* soft glow */}
        <span aria-hidden className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-[#8fb0ff]/30 blur-3xl" />

        <span className="relative flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#ffd166] opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-[#ffd166]" />
            </span>
            {promo.badge}
          </span>
          <Sparkles className="size-5 text-[#ffd166]" aria-hidden />
        </span>

        <span className="relative mt-5 flex items-start gap-4">
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/25 transition-transform duration-300 group-hover:rotate-[-6deg] group-hover:scale-105">
            <Icon className="size-7" aria-hidden />
          </span>
          <span className="min-w-0">
            <span className="block text-sm text-white/75">{promo.headline}</span>
            <span className="mt-1 block text-lg font-semibold leading-snug">{item.title}</span>
            {item.subtitle && <span className="mt-1 block text-xs text-white/60">{item.subtitle}</span>}
          </span>
        </span>

        <span className="relative mt-6 flex items-center justify-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-[#2b1866] transition-colors group-hover:bg-[#ffd166]">
          {promo.cta}
          <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </span>
      </span>
    </a>
  );
}

function Tile({ item, wide }: { item: LinkItem; wide?: boolean }) {
  const Icon = icons[item.icon];
  return (
    <a
      href={item.url}
      {...external(item.url ?? "")}
      className={`group relative flex rounded-2xl p-4 transition-transform duration-300 hover:-translate-y-0.5 ${tileColors[item.color]} ${
        wide ? "items-center gap-4" : "min-h-36 flex-col justify-between"
      }`}
    >
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/15 ring-1 ring-white/20">
        <Icon className="size-5" aria-hidden />
      </span>
      <span className={`min-w-0 ${wide ? "" : "mt-4 pr-4"}`}>
        <span className="block text-sm font-semibold leading-snug">{item.title}</span>
        {item.subtitle && <span className="mt-0.5 block truncate text-xs opacity-70">{item.subtitle}</span>}
      </span>
      <ArrowUpRight
        className={`size-4 opacity-70 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 ${
          wide ? "ml-auto" : "absolute right-3 top-3"
        }`}
        aria-hidden
      />
    </a>
  );
}

/** A service that isn't available yet: striped, locked and marked "Coming soon". */
function LockedTile({ item }: { item: LinkItem }) {
  const Icon = icons[item.icon];
  return (
    <div
      aria-disabled="true"
      className="relative flex min-h-36 cursor-not-allowed select-none flex-col justify-between overflow-hidden rounded-2xl border border-dashed border-line bg-surface p-4 text-fg"
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-60 [background-image:repeating-linear-gradient(135deg,var(--ghost)_0_10px,transparent_10px_20px)]"
      />
      <span className="relative flex items-start justify-between">
        <span className="grid size-11 place-items-center rounded-xl bg-accent-soft text-accent">
          <Icon className="size-5" aria-hidden />
        </span>
        <span className="grid size-7 place-items-center rounded-full bg-fg/10">
          <Lock className="size-3.5" aria-hidden />
        </span>
      </span>
      <span className="relative mt-4">
        <span className="block text-sm font-semibold leading-snug">{item.title}</span>
        <span className="mt-1 inline-block animate-shimmer bg-[linear-gradient(90deg,var(--muted)_0%,var(--muted)_40%,var(--accent)_50%,var(--muted)_60%,var(--muted)_100%)] bg-[length:200%_100%] bg-clip-text text-xs font-semibold uppercase tracking-[0.18em] text-transparent">
          Coming soon
        </span>
      </span>
    </div>
  );
}
