"use client";

// Fixed pill navbar with dropdowns: Profile and Career list their sections, Projects lists the
// categories (each with a side menu of its projects). Dropdowns open on click/tap, and on hover
// (with a short delay) for mouse users. Small screens get a full-screen menu with accordions.
// The bar hides on scroll down and highlights the section in view. On sub-pages (onHome=false)
// links point back to "/#id".

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import {
  ArrowRight,
  ArrowUpRight,
  Brain,
  Briefcase,
  ChartColumn,
  ChartPie,
  ChartScatter,
  ChevronDown,
  ChevronRight,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Menu,
  ScanEye,
  User,
  Wrench,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  navMenu,
  navSectionIds,
  profile,
  projectGroups,
  projects,
  type NavIcon,
  type NavLink,
  type Project,
  type ProjectGroup,
} from "@/content/profile";
import { projectCategoryHref, selectProjectCategory } from "./projectCategory";
import { ThemeSwitch } from "./ThemeSwitch";
import { Logo } from "./Logo";

const linkIcons: Record<NavIcon, LucideIcon> = {
  about: User,
  skills: Wrench,
  education: GraduationCap,
  experience: Briefcase,
  publications: FileText,
};

const categoryIcons: Record<ProjectGroup, LucideIcon> = {
  "Computer Vision": ScanEye,
  "Machine Learning": Brain,
  "Web Dashboard": LayoutDashboard,
  "Power BI": ChartColumn,
  "Looker Studio": ChartPie,
  Tableau: ChartScatter,
};

// Categories that have projects, newest project first (same order as the Projects section).
const projectMenu = projectGroups
  .map((name) => ({ name, items: projects.filter((p) => p.group === name) }))
  .filter((g) => g.items.length > 0);

const ease = [0.22, 1, 0.36, 1] as const;
// Hover intent: open after a short pause, close a little later so the pointer can cross gaps.
const HOVER_OPEN_MS = 120;
const HOVER_CLOSE_MS = 250;

const panelClass =
  "relative rounded-2xl border border-line bg-surface p-1.5 shadow-[0_16px_40px_-12px_rgb(0_0_0/0.35)]";
const rowClass =
  "flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-sm text-fg transition-colors hover:bg-surface-2 focus-visible:bg-surface-2";
const iconBoxClass = "grid size-7 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent";

export function Navbar({ onHome = true }: { onHome?: boolean }) {
  const { scrollY } = useScroll();
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState<string>("");
  // Desktop: which dropdown is open, and which project category's side menu.
  const [menu, setMenu] = useState<string | null>(null);
  const [category, setCategory] = useState<ProjectGroup | null>(null);
  // Mobile: full-screen menu and its open accordions.
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileGroup, setMobileGroup] = useState<string | null>(null);
  const [mobileCategory, setMobileCategory] = useState<ProjectGroup | null>(null);

  const navRef = useRef<HTMLElement>(null);
  const triggers = useRef<Record<string, HTMLButtonElement | null>>({});
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setHidden(y > prev && y > 200 && !mobileOpen && !menu);
    setScrolled(y > 20);
  });

  // Highlight the section currently in the middle of the screen ("top", the hero, clears it).
  useEffect(() => {
    if (!onHome) return;
    const sections = ["top", ...navSectionIds]
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => !!el);
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(e.target.id);
        });
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    sections.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [onHome]);

  // Escape closes whatever is open (focus returns to the dropdown's button);
  // a click outside the navbar closes the desktop dropdown.
  useEffect(() => {
    if (!menu && !mobileOpen) return;
    const close = (all: boolean) => {
      clearTimeout(hoverTimer.current);
      setMenu(null);
      setCategory(null);
      if (all) {
        setMobileOpen(false);
        setMobileGroup(null);
        setMobileCategory(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (menu) triggers.current[menu]?.focus();
      close(true);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (menu && !navRef.current?.contains(e.target as Node)) close(false);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [menu, mobileOpen]);

  // Clear a pending hover timer when the navbar unmounts.
  useEffect(() => () => clearTimeout(hoverTimer.current), []);

  const href = (id: string) => (onHome ? `#${id}` : `/#${id}`);

  function closeMenu() {
    clearTimeout(hoverTimer.current);
    setMenu(null);
    setCategory(null);
  }

  function closeAll() {
    closeMenu();
    setMobileOpen(false);
    setMobileGroup(null);
    setMobileCategory(null);
  }

  function toggleMenu(label: string) {
    clearTimeout(hoverTimer.current);
    setCategory(null);
    setMenu((m) => (m === label ? null : label));
  }

  // Hover intent for mouse users only (touch and pen use taps).
  function hoverOpen(e: React.PointerEvent, label: string) {
    if (e.pointerType !== "mouse") return;
    clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => {
      setMenu((m) => {
        if (m !== label) setCategory(null);
        return label;
      });
    }, menu ? 0 : HOVER_OPEN_MS);
  }

  function hoverClose(e: React.PointerEvent) {
    if (e.pointerType !== "mouse") return;
    clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(closeMenu, HOVER_CLOSE_MS);
  }

  function openCategory(name: string) {
    if (onHome) selectProjectCategory(name);
    closeAll();
  }

  const isActive = (ids: string[]) => ids.includes(active);

  return (
    <>
      <motion.header
        animate={{ y: hidden ? "-120%" : "0%" }}
        transition={{ duration: 0.35, ease }}
        className="fixed inset-x-0 top-0 z-50 px-4 pt-4 sm:px-6"
      >
        <nav
          ref={navRef}
          aria-label="Main"
          className={`mx-auto flex max-w-7xl items-center justify-between gap-4 rounded-full border px-3 py-2 transition-all duration-300 sm:px-4 ${
            scrolled || !onHome || menu
              ? "border-line bg-bg/75 shadow-[0_8px_30px_rgb(0_0_0/0.06)] backdrop-blur-xl"
              : "border-transparent bg-transparent"
          }`}
        >
          <Link
            href="/"
            aria-label={`${profile.displayName} — home`}
            className="group flex items-center gap-2 pl-1 text-sm font-semibold tracking-tight"
          >
            <Logo className="size-8 shrink-0 rounded-full dark:ring-1 dark:ring-white/25 transition-transform duration-500 motion-safe:group-hover:rotate-[360deg]" />
            <span className="hidden sm:inline">{profile.displayName}</span>
          </Link>

          {/* Desktop menu */}
          <ul className="hidden items-center gap-1 lg:flex">
            {navMenu.map((entry) => {
              if (entry.kind === "link") {
                return (
                  <li key={entry.label}>
                    <a href={href(entry.id)} className={topItemClass(active === entry.id)}>
                      {active === entry.id && <ActivePill />}
                      {entry.label}
                    </a>
                  </li>
                );
              }

              const label = entry.label;
              const open = menu === label;
              const ids = entry.kind === "group" ? entry.items.map((i) => i.id) : [entry.id];
              const panelId = `nav-${label.toLowerCase()}`;
              return (
                <li
                  key={label}
                  className="relative"
                  onPointerEnter={(e) => hoverOpen(e, label)}
                  onPointerLeave={hoverClose}
                >
                  <button
                    ref={(el) => {
                      triggers.current[label] = el;
                    }}
                    type="button"
                    aria-expanded={open}
                    aria-controls={panelId}
                    onClick={() => toggleMenu(label)}
                    className={topItemClass(isActive(ids) || open)}
                  >
                    {(isActive(ids) || open) && <ActivePill />}
                    {label}
                    <ChevronDown
                      aria-hidden
                      className={`size-3.5 transition-transform duration-300 ${open ? "rotate-180" : ""}`}
                    />
                  </button>

                  <AnimatePresence>
                    {open && (
                      <motion.div
                        id={panelId}
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.2, ease }}
                        // pt-3 keeps a hover bridge between the button and the panel.
                        className="absolute left-1/2 top-full -translate-x-1/2 pt-3"
                      >
                        <div className={panelClass}>
                          <PanelPointer />
                          {entry.kind === "group" ? (
                            <SectionList items={entry.items} href={href} onPick={closeAll} />
                          ) : (
                            <CategoryList
                              onHome={onHome}
                              openCategory={category}
                              setOpenCategory={setCategory}
                              onPickCategory={openCategory}
                              onPickProject={closeAll}
                              allHref={href("projects")}
                            />
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </li>
              );
            })}
          </ul>

          <div className="flex items-center gap-2">
            <ThemeSwitch />
            <a
              href={href("contact")}
              className="hidden items-center gap-1 rounded-full bg-fg px-4 py-2 text-sm font-medium text-bg transition-transform hover:scale-[1.03] md:inline-flex"
            >
              Let&apos;s talk <ArrowUpRight className="size-4" />
            </a>
            <button
              type="button"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              aria-controls="mobile-menu"
              onClick={() => (mobileOpen ? closeAll() : setMobileOpen(true))}
              className="grid size-9 place-items-center rounded-full border border-line lg:hidden"
            >
              {mobileOpen ? <X className="size-4" /> : <Menu className="size-4" />}
            </button>
          </div>
        </nav>
      </motion.header>

      {/* Mobile menu: full screen, groups open as accordions */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            id="mobile-menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 overflow-y-auto bg-bg/95 px-6 pt-28 pb-12 backdrop-blur-xl lg:hidden"
          >
            <ul>
              {navMenu.map((entry, i) => {
                const open = mobileGroup === entry.label;
                return (
                  <motion.li
                    key={entry.label}
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.04 * i, ease }}
                    className="border-b border-line"
                  >
                    {entry.kind === "link" ? (
                      <a href={href(entry.id)} onClick={closeAll} className="block py-4 text-3xl font-semibold tracking-tight">
                        {entry.label}
                      </a>
                    ) : (
                      <>
                        <button
                          type="button"
                          aria-expanded={open}
                          onClick={() => {
                            setMobileGroup(open ? null : entry.label);
                            setMobileCategory(null);
                          }}
                          className="flex w-full items-center justify-between py-4 text-left text-3xl font-semibold tracking-tight"
                        >
                          {entry.label}
                          <ChevronDown
                            aria-hidden
                            className={`size-6 text-muted transition-transform duration-300 ${open ? "rotate-180" : ""}`}
                          />
                        </button>
                        <Accordion open={open}>
                          {entry.kind === "group" ? (
                            <SectionList items={entry.items} href={href} onPick={closeAll} />
                          ) : (
                            <MobileCategories
                              onHome={onHome}
                              openCategory={mobileCategory}
                              setOpenCategory={setMobileCategory}
                              onPickCategory={openCategory}
                              onPickProject={closeAll}
                            />
                          )}
                        </Accordion>
                      </>
                    )}
                  </motion.li>
                );
              })}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function topItemClass(highlighted: boolean) {
  return `relative inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-sm transition-colors ${
    highlighted ? "text-fg" : "text-muted hover:text-fg"
  }`;
}

/** Sliding background behind the highlighted top-level item. */
function ActivePill() {
  return (
    <motion.span
      layoutId="nav-active"
      className="absolute inset-0 -z-10 rounded-full bg-surface-2"
      transition={{ type: "spring", stiffness: 400, damping: 35 }}
    />
  );
}

/** Small diamond at the top of a dropdown, pointing at its menu title. */
function PanelPointer() {
  return (
    <span
      aria-hidden
      className="absolute -top-1.5 left-1/2 size-3 -translate-x-1/2 rotate-45 border-l border-t border-line bg-surface"
    />
  );
}

/** Profile / Career dropdown content: icon + section title. */
function SectionList({
  items,
  href,
  onPick,
}: {
  items: NavLink[];
  href: (id: string) => string;
  onPick: () => void;
}) {
  return (
    <ul className="min-w-40">
      {items.map((item) => {
        const Icon = linkIcons[item.icon];
        return (
          <li key={item.id}>
            <a href={href(item.id)} onClick={onPick} className={`${rowClass} whitespace-nowrap pr-4`}>
              <span className={iconBoxClass}>
                <Icon className="size-3.5" aria-hidden />
              </span>
              {item.label}
            </a>
          </li>
        );
      })}
    </ul>
  );
}

/** Projects dropdown: categories; each arrow opens a side menu with that category's projects. */
function CategoryList({
  onHome,
  openCategory,
  setOpenCategory,
  onPickCategory,
  onPickProject,
  allHref,
}: {
  onHome: boolean;
  openCategory: ProjectGroup | null;
  setOpenCategory: (name: ProjectGroup | null) => void;
  onPickCategory: (name: string) => void;
  onPickProject: () => void;
  allHref: string;
}) {
  // Show the side menu on the left when there isn't room on the right.
  const [flip, setFlip] = useState(false);

  function open(name: ProjectGroup, row: HTMLElement) {
    setFlip(row.getBoundingClientRect().right + 280 > window.innerWidth);
    setOpenCategory(name);
  }

  return (
    <ul className="min-w-52">
      {projectMenu.map(({ name, items }) => {
        const Icon = categoryIcons[name];
        const isOpen = openCategory === name;
        const sideId = `nav-category-${name.toLowerCase().replace(/\s+/g, "-")}`;
        return (
          <li
            key={name}
            className="relative"
            onPointerEnter={(e) => e.pointerType === "mouse" && open(name, e.currentTarget)}
          >
            <div className={`flex items-center rounded-xl ${isOpen ? "bg-surface-2" : ""}`}>
              <a
                href={projectCategoryHref(name, onHome)}
                onClick={() => onPickCategory(name)}
                className={`${rowClass} flex-1 whitespace-nowrap hover:bg-transparent`}
              >
                <span className={iconBoxClass}>
                  <Icon className="size-3.5" aria-hidden />
                </span>
                {name}
              </a>
              <button
                type="button"
                aria-label={`Show ${name} projects`}
                aria-expanded={isOpen}
                aria-controls={sideId}
                onClick={(e) => (isOpen ? setOpenCategory(null) : open(name, e.currentTarget.closest("li")!))}
                className="mr-1 grid size-7 place-items-center rounded-lg text-muted transition-colors hover:bg-bg hover:text-fg"
              >
                <ChevronRight aria-hidden className={`size-4 transition-transform ${isOpen && flip ? "rotate-180" : ""}`} />
              </button>
            </div>

            <AnimatePresence>
              {isOpen && (
                <motion.div
                  id={sideId}
                  initial={{ opacity: 0, x: flip ? 6 : -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: flip ? 6 : -6 }}
                  transition={{ duration: 0.18, ease }}
                  // The padding keeps a hover bridge to the side menu.
                  className={`absolute -top-1.5 ${flip ? "right-full pr-3" : "left-full pl-3"}`}
                >
                  <div className={panelClass}>
                    <span
                      aria-hidden
                      className={`absolute top-4 size-3 rotate-45 bg-surface ${
                        flip ? "-right-1.5 border-r border-t border-line" : "-left-1.5 border-b border-l border-line"
                      }`}
                    />
                    <ProjectLinks items={items} onPick={onPickProject} />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </li>
        );
      })}
      <li className="mt-1 border-t border-line pt-1">
        <a href={allHref} onClick={onPickProject} className={`${rowClass} justify-between text-accent`}>
          All projects
          <ArrowRight className="size-4" aria-hidden />
        </a>
      </li>
    </ul>
  );
}

/** Project title + year rows, linking to each detail page. `wrap` lets long titles wrap (mobile). */
function ProjectLinks({ items, onPick, wrap = false }: { items: Project[]; onPick: () => void; wrap?: boolean }) {
  return (
    <ul className={wrap ? "" : "min-w-56"}>
      {items.map((p) => (
        <li key={p.slug}>
          <Link
            href={`/projects/${p.slug}`}
            onClick={onPick}
            className={`${rowClass} justify-between gap-6 ${wrap ? "items-start" : "whitespace-nowrap"}`}
          >
            {p.title}
            <span className="shrink-0 font-mono text-xs leading-5 text-muted">{p.year}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Mobile Projects accordion: categories, each opening its project list below it. */
function MobileCategories({
  onHome,
  openCategory,
  setOpenCategory,
  onPickCategory,
  onPickProject,
}: {
  onHome: boolean;
  openCategory: ProjectGroup | null;
  setOpenCategory: (name: ProjectGroup | null) => void;
  onPickCategory: (name: string) => void;
  onPickProject: () => void;
}) {
  return (
    <ul>
      {projectMenu.map(({ name, items }) => {
        const Icon = categoryIcons[name];
        const isOpen = openCategory === name;
        return (
          <li key={name}>
            <div className="flex items-center">
              <a href={projectCategoryHref(name, onHome)} onClick={() => onPickCategory(name)} className={`${rowClass} flex-1`}>
                <span className={iconBoxClass}>
                  <Icon className="size-3.5" aria-hidden />
                </span>
                {name}
              </a>
              <button
                type="button"
                aria-label={`Show ${name} projects`}
                aria-expanded={isOpen}
                onClick={() => setOpenCategory(isOpen ? null : name)}
                className="grid size-9 place-items-center rounded-lg text-muted"
              >
                <ChevronDown aria-hidden className={`size-4 transition-transform ${isOpen ? "rotate-180" : ""}`} />
              </button>
            </div>
            <Accordion open={isOpen}>
              <div className="pl-9">
                <ProjectLinks items={items} onPick={onPickProject} wrap />
              </div>
            </Accordion>
          </li>
        );
      })}
    </ul>
  );
}

/** Height-animated container for the mobile accordions. */
function Accordion({ open, children }: { open: boolean; children: React.ReactNode }) {
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.3, ease }}
          className="overflow-hidden"
        >
          <div className="pb-3">{children}</div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
