# Sabari 2.0 — template1 / "workbench" (React + Vite + Tailwind)

The React version of `../template1-workbench`. It renders the same markup and uses the original stylesheet unchanged, with the same animations, 3D keyboard, chat and form. The original static template is kept as it is, beside this folder.

```bash
npm install
npm run dev            # static content, http://localhost:5173
npm run dev:dynamic    # content fetched from the API
```

## Static and dynamic mode

| | Where the content comes from | Commands |
|---|---|---|
| **static** | `src/data/portfolio.js`, bundled into the build | `npm run dev:static`, `npm run build:static` → `dist/static` |
| **dynamic** | fetched from `VITE_API_URL` when the page loads | `npm run dev:dynamic`, `npm run build:dynamic` → `dist/dynamic` |

`npm run build:all` builds both. Plain `npm run dev` / `npm run build` (output in `dist/`) use the mode set in `.env`, which is `static` for now.

The settings live in the env files:

```ini
VITE_DATA_MODE=dynamic                       # static | dynamic
VITE_API_URL=https://api.example.com/me      # your endpoint
VITE_API_FALLBACK=true                       # if the API fails, show the built-in content
VITE_API_TIMEOUT=8000                        # optional, ms
```

- `.env` holds the defaults. `.env.static` and `.env.dynamic` hold the settings for each mode. For local overrides, use `.env.local` or `.env.dynamic.local`; git ignores both.
- `.env.dynamic` currently points at `/portfolio.sample.json`, a copy of the built-in content in `public/`. That way dynamic mode already works before your API exists. When the API is ready, change that one line.
- On Vercel, set `VITE_DATA_MODE` and `VITE_API_URL` as environment variables. They are read at **build** time, so redeploy after you change them.

### The API contract
Run `npm run export:data` to write the full content as JSON to `public/portfolio.sample.json`. That file is the shape your API should return.

- The API can return the object itself or wrap it as `{ "data": { ... } }`.
- **Partial responses are fine.** The response is merged over the built-in content: objects merge key by key, and arrays and values replace the defaults. For example, `{ "experience": [...] }` replaces only the experience list.
- The API must allow your site's origin (CORS), because the browser calls it directly.
- Images (`profile.portrait`, `profile.avatar`) can be full URLs. Relative paths are served from `public/`.

Top-level keys: `meta`, `config`, `chat`, `profile`, `hero`, `marquee`, `approach` (including `stats`), `sections` (the headings for each section), `experience`, `education`, `achievements`, `links`, `footer`, `skills`, `keyboard`, `featured`, `workbench`.

A few fields accept inline markup: `==highlight==`, `[[pixel underline]]` and `**bold**`. A stat `value` is a list of parts: `"text"`, `{ "count": 38 }` (animated counter) or `{ "small": "MB" }`.

Pixel sprites (`src/data/sprites.js`) and brand icons (`src/data/icons.js`) are part of the design, so they stay in the code. The API refers to them by name, for example `"sprite": "rocket"` or `"icon": "github"`.

## What's where
- `src/data/portfolio.js`: all the content (static mode, and the fallback in dynamic mode).
- `src/data/loadPortfolio.js`: switches between static and dynamic, fetches from the API and merges the response.
- `src/components/*`: one component per section, matching the original `index.html` element for element.
- `src/engine/index.js`: the motion from the original `js/main.js`: boot loader, Lenis, GSAP ScrollTrigger choreography, theme flip, work reel, scramble, cursor trail and portrait pixel reveal. It starts after React has rendered and cleans everything up on unmount.
- `src/engine/keyboard.js`: the Three.js skills keyboard (the original `js/scene.js`), including the click sound.
- `src/engine/chatBrain.js` and `src/components/Chat.jsx`: the "Sabari (AI)" chat. It answers only from the loaded content, so in dynamic mode it knows whatever the API sends.
- `src/styles/template.css`: the original `styles.css`, unchanged.
- `src/index.css`: Tailwind v4 **without its preflight reset**, so it can't change the template's look. Its utilities are available for anything new you add.
- `api/chat.js`: the Vercel function that keeps the Gemini key on the server (set `GEMINI_API_KEY` on Vercel).
- `public/assets`: the photo, avatar, click sound and screenshots.

Libraries use the same versions as the original CDN builds: three 0.158, GSAP 3.12.5, Lenis 1.1.13.

## Differences from the static template
- The original `index.html` has a stray `fyue` text node in the stats block. It shows on the page and pushes a stat card onto a second row. The React version leaves it out.
- Some content that was hard-coded in `index.html` (experience, education, headings, stats and links) now comes from the data file, so the API can supply it.
