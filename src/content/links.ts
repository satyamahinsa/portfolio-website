// Content for the hidden /links page (a personal "linktree").
// It isn't linked from the navbar or anywhere else on the site.
//
// To add a link, add one line to the `items` of a section. Fields:
//   title     – use the title of the page the link opens
//   url       – where it goes ("mailto:..." for email)
//   subtitle  – small grey text under the title (optional)
//   icon      – one of the names in LinkIcon below
//   color     – "forms" (purple), "navy", "light" or "ink"
//   locked    – true shows the tile as "Coming soon" and makes it unclickable

import { profile } from "./profile";

export type LinkIcon = "form" | "mail" | "ai" | "vision" | "globe" | "rocket";
export type LinkColor = "forms" | "navy" | "light" | "ink";

export type LinkItem = {
  title: string;
  url?: string;
  subtitle?: string;
  icon: LinkIcon;
  color: LinkColor;
  locked?: boolean;
};

export type LinkSection = {
  id: string;
  label: string;
  // promo: one big, eye-catching card · grid: two-column tiles · list: full-width tiles
  layout: "promo" | "grid" | "list";
  items: LinkItem[];
};

// The portfolio-website order form, shown both as the promo and in Services.
const orderForm: LinkItem = {
  title: "Formulir Pemesanan Website Portfolio", // the Google Form's own title
  url: "https://forms.gle/9tsugf22awMfz7EB8",
  subtitle: "Google Forms",
  icon: "form",
  color: "forms",
};

// Shown on the promo card above its title.
export const promo = {
  badge: "Promo",
  headline: "Get your own portfolio website",
  cta: "Order now",
};

export const linkSections: LinkSection[] = [
  {
    id: "promo",
    label: "Promo",
    layout: "promo",
    items: [orderForm],
  },
  {
    id: "services",
    label: "Services",
    layout: "grid",
    items: [
      orderForm,
      { title: "AI & Computer Vision", icon: "vision", color: "ink", locked: true },
    ],
  },
  {
    id: "contact",
    label: "Contact",
    layout: "list",
    items: [
      { title: "Email", url: `mailto:${profile.email}`, subtitle: profile.email, icon: "mail", color: "navy" },
    ],
  },
];
