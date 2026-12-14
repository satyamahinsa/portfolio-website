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

const orderForm = "https://forms.gle/9tsugf22awMfz7EB8";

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
    items: [
      { title: "Formulir Pemesanan Website Portfolio", url: orderForm, subtitle: "Google Forms", icon: "form", color: "forms" },
    ],
  },
  {
    id: "services",
    label: "Services",
    layout: "grid",
    items: [
      { title: "Formulir Pemesanan Website Portfolio", url: orderForm, subtitle: "Google Forms", icon: "form", color: "forms" },
      { title: "AI & Computer Vision", icon: "vision", color: "ink", locked: true },
    ],
  },
  {
    id: "contact",
    label: "Contact",
    layout: "list",
    items: [
      { title: "Email", url: "mailto:gdmahinsa@gmail.com", subtitle: "gdmahinsa@gmail.com", icon: "mail", color: "navy" },
    ],
  },
];

// Main site address, shown at the bottom of the page.
export const siteUrl = "https://satyamahinsa.my.id";
