# Gede Satyamahinsa — Portfolio

Personal portfolio built with **Next.js 16 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS v4**, **Motion**, and **Lenis** smooth scroll.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Edit content

All text lives in [`src/content/profile.ts`](src/content/profile.ts): profile, about, skills, education, achievements, experience, publications, and projects.

- **Photo:** put an image in `public/` (e.g. `public/profile.jpg`) and set `profile.photo = "/profile.jpg"`.
- **CV button:** put the PDF in `public/` (e.g. `public/cv.pdf`) and set `profile.cvUrl = "/cv.pdf"`.
- **GitHub / Scholar links:** fill `profile.socials.github` / `profile.socials.scholar`.
- **Projects:** each entry in `projects` gets its own page at `/projects/<slug>` and appears under its `group` (category) in the Projects section. Thumbnails go in `public/projects/`.

## Links page

`/links` is a hidden "linktree" page (it isn't linked from the rest of the site). Its sections and buttons live in [`src/content/links.ts`](src/content/links.ts): add one line to a section's `items` to add a link, or set `locked: true` to show a "Coming soon" tile.

## Theme

The switch in the navbar offers **Auto** (follows the OS light/dark setting), **Day**, and **Night**. The choice is saved in `localStorage`, and an inline script in `src/app/layout.tsx` applies it before first paint. Colors are CSS variables in `src/app/globals.css` (navy primary accent, black/white secondary).

## Deploy

The site is hosted on **Cloudflare** at https://satyamahinsa.my.id. Every push to `main` on GitHub rebuilds and redeploys it automatically.
