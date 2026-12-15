# CLAUDE.md: Prospect demo site

This repo is a **concept/demo website** built for a potential client. It is hosted on
GitHub Pages so the prospect can view it at a shareable link. Read this file fully
before making changes.

## Project facts (fill these in for each prospect)

- **Business name:** What's in My Fridge (concept web app; no existing business or brand found)
- **Industry / what they do:** Recipe discovery: users enter ingredients they have and get meal ideas with photos, instructions and filters
- **Location / service area:** Online, anywhere
- **Phone / email to display:** None: recipe-only site, no contact section (removed at the user's request)
- **Brand colors:** None published; derived playful kitchen palette: tomato #c7361f, mustard #ffc23d, basil #237a40, cream #fff6e9, espresso #2b1a12. Fonts: Fredoka (headings), Nunito (body), Caveat (handwritten eyebrows)
- **Tone:** Fun, cheerful kitchen: sticker shadows, gingham, food doodles, anti-food-waste
- **Key goal of the site:** Let visitors find a meal from their ingredients in under a minute
- **Data source:** TheMealDB public API (`https://www.themealdb.com/api/json/v1/1/`, free test key `1`).
  This is the one approved external dependency besides Google Fonts. Recipe photos are hot-linked from
  TheMealDB (`strMealThumb` + `/medium` or `/large`). The free key only filters by one ingredient per call,
  so `js/fridge.js` queries each ingredient and ranks meals by how many match. For a public launch,
  get a TheMealDB supporter key and credit TheMealDB.

## Tech rules

- Plain **HTML, CSS and vanilla JavaScript only**. No frameworks, no npm, no build step.
  The site must work by opening `index.html` directly and on GitHub Pages as-is.
- All paths must be **relative** (`css/styles.css`, not `/css/styles.css`), because
  GitHub Pages serves project sites from a subfolder (`username.github.io/repo-name/`).
- Theme the site through the CSS custom properties at the top of `css/styles.css`
  (`--color-*`, `--font-*`). Don't hard-code colors elsewhere.
- Keep `.nojekyll` in the root so GitHub Pages serves files untouched.
- Images go in `assets/img/`. Use compressed `.webp` or `.jpg`, max ~300 KB each,
  and always set `width`, `height`, `alt` and `loading="lazy"` (except the hero image).
- No external dependencies except Google Fonts (already wired up in `index.html`).

## Design and quality bar

- **Mobile-first.** Check every section at 375px wide before calling it done.
- Accessible: semantic landmarks (`header`, `nav`, `main`, `footer`), one `h1`,
  logical heading order, visible focus states, color contrast at WCAG AA or better,
  and the mobile menu must work with keyboard and screen readers.
- Fast: no heavy animation libraries; respect `prefers-reduced-motion`.
- Make it look specific to this business. Avoid generic stock-template layouts:
  pick a layout, imagery style and typography that suit the brand.

## Honesty rules (important)

- This is a **demo**. Keep the "Concept preview" banner and the `noindex` meta tag
  and `robots.txt` until the client signs and the site goes live.
- **Never invent** reviews, testimonials, awards, prices, staff names, certifications
  or statistics. Use clearly marked placeholders (e.g. `[Customer review here]`) or
  only real, public information the business has published.
- Only use the business's logo or photos if they're publicly available and it's
  clear this is a concept for them; otherwise use neutral placeholder images.

## Contact form

The contact section uses `mailto:` and `tel:` links by default (no backend on
GitHub Pages). If a working form is wanted later, use a hosted form service
(e.g. Formspree or Netlify Forms) and note it in the README.

## Git workflow

- Commit in small, descriptive steps (e.g. "Add services section with 6 cards").
- Push to `main`; GitHub Pages deploys from `main` / root.
- Before pushing, re-check: relative paths, no console errors, mobile layout, banner present.

## Going live (when a client signs)

1. Remove the demo banner (`.demo-banner` in `index.html`).
2. Remove `<meta name="robots" content="noindex, nofollow">` and update `robots.txt`
   to allow crawling, and add a `sitemap.xml`.
3. Replace all placeholders with real, client-approved content.
4. Set the canonical URL, Open Graph tags and favicon for the real domain.
5. Move hosting if desired (Netlify / Vercel / Cloudflare Pages connect to this repo).
