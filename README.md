# DSM — Digital Software Market

> A premium, concierge-grade storefront for genuine software licensing — Microsoft, Adobe, Autodesk & more. Dark, cinematic, and just a little bit extra.

<p align="center">
  <img alt="Vite" src="https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white" />
  <img alt="React" src="https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" />
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind-3-06B6D4?logo=tailwindcss&logoColor=white" />
  <img alt="Three.js" src="https://img.shields.io/badge/Three.js-r182-000000?logo=threedotjs&logoColor=white" />
  <img alt="Vitest" src="https://img.shields.io/badge/Tested%20with-Vitest-6E9F18?logo=vitest&logoColor=white" />
  <img alt="License" src="https://img.shields.io/badge/License-Personal-lightgrey" />
</p>

DSM Online is a boutique e-commerce front end for a software-licensing business. It pairs an editorial marketing site with a searchable storefront, live 3D product models, and a built-in AI shopping assistant. Think "luxury watch boutique," but the watches are Office 365 seats and AutoCAD licenses.

<p align="center">
  <img src="assets/demo.gif" alt="DSM Online — animated walkthrough" width="100%" />
  <br />
  <em>Drop a short screen-capture GIF at <code>assets/demo.gif</code> to bring this walkthrough to life.</em>
</p>

<p align="center">
  <img src="docs/media/hero-desktop.jpg" alt="DSM hero — Digital Software Market" width="100%" />
</p>

## Highlights

- **Cinematic hero** — an animated Three.js wireframe mesh that reacts to your cursor and shifts accent colours on hover.
- **Editorial landing page** — brand spotlights, role-based product grids, trust sections, and stat statements, all with scroll-reveal choreography.
- **Full storefront** — brand / category / license-type filters, grid & list views, sorting, and instant search.
- **3D product viewer** — real `<model-viewer>` GLB models so shoppers can spin a product before they buy.
- **AI concierge** — a global chat assistant *and* per-product AI popups, wired to a backend that understands shopping intent.
- **Marketing / chat-only modes** — a settings panel lets you flip the whole experience into a stripped-down AI-only view.
- **Genuinely responsive** — hero CTAs stack on phones, trust badges wrap gracefully, and every section is tuned from 390px up.

## Screens

| Home (full) | Storefront | Mobile |
| --- | --- | --- |
| <img src="docs/media/home-full.png" width="260" /> | <img src="docs/media/store-desktop.png" width="260" /> | <img src="docs/media/hero-mobile.jpg" width="130" /> |

## Tech stack

- **Vite** + **React 18** + **TypeScript** — fast, typed foundation
- **Tailwind CSS** + **shadcn/ui** (Radix primitives) — the design system
- **Three.js** + **@google/model-viewer** — the 3D hero and product models
- **React Router** — home / store routing
- **TanStack Query** — data fetching & caching
- **Vitest** + **Testing Library** — unit tests

## Getting started

New to the JavaScript world? No worries — here's the whole thing, copy-paste ready.

### Prerequisites

- **Node.js 18+** and **npm**. The easiest way to get them is [nvm](https://github.com/nvm-sh/nvm#installing-and-updating):
  ```sh
  # install nvm, then:
  nvm install 20
  nvm use 20
  node -v   # should print v20.x
  ```
- **git** to clone the repo.

### Install & run

```sh
# 1. Clone it
git clone https://github.com/waleedsworld/dsmonline.git
cd dsmonline

# 2. Install dependencies (grab a coffee — there are a lot of them)
npm install

# 3. Start the dev server with hot reload
npm run dev
```

Then open **http://localhost:8080** and you're in.

### Configuration

The site talks to a product & AI backend. By default it uses the hosted API, so it runs out of the box. To point it somewhere else, copy the example env file and edit it:

```sh
cp .env.example .env
# then set VITE_API_BASE to your backend
```

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_BASE` | hosted API | Base URL for the DSM product & AI backend |

### Build for production

```sh
npm run build     # outputs to dist/
npm run preview   # serve the production build locally to sanity-check it
```

### Other scripts

| Command | What it does |
| --- | --- |
| `npm run lint` | Run ESLint across the project |
| `npm run test` | Run the Vitest suite once |
| `npm run test:watch` | Run tests in watch mode |
| `npm run build:dev` | Build using development mode settings |

## Usage

- **Browse the landing page** — scroll through the editorial sections; the hero mesh follows your cursor and every section reveals on scroll.
- **Shop the storefront** — head to `/store`, then filter by brand, category, or license type, switch between grid and list views, sort, and search instantly.
- **Spin a product in 3D** — open a product with a GLB model and drag to orbit it inside the `<model-viewer>`.
- **Ask the concierge** — tap the floating chat button for the global AI assistant, or open a product's AI popup for context-aware help.
- **Flip modes** — open the settings panel to switch between the full marketing experience and a stripped-down, chat-only view.

## Architecture

The app is a single-page React front end. Routing splits the editorial landing page from the storefront; a global `AppContext` holds cart, AI, and mode state; and a typed `api.ts` client is the single door to the DSM backend.

```mermaid
flowchart TD
  subgraph Browser
    Router[React Router]
    Router --> Index[Index — landing]
    Router --> Store[Storefront]
    Index --> Sections[Hero / BrandSpotlight / RoleGrid / Trust ...]
    Store --> Grid[Product grid + filters + search]
    Sections --> Three[Three.js hero mesh]
    Grid --> Viewer[model-viewer GLB]
    Ctx[(AppContext — cart, AI, mode)]
    Index -. reads/writes .-> Ctx
    Store -. reads/writes .-> Ctx
    Chat[Global AI chat + product popups] --> Ctx
  end
  Ctx --> API[lib/api.ts — typed client]
  Grid --> API
  Chat --> API
  API --> Backend[(DSM product & AI backend)]
```

### Project structure

```
src/
  components/     UI + section components (Hero, Storefront pieces, AI chat, 3D viewer…)
  components/ui/  shadcn/ui primitives
  contexts/       AppContext — global state, cart, AI actions, marketing mode
  pages/          Index (landing), Storefront, NotFound
  lib/            api.ts — typed client for the DSM backend
  hooks/          reusable React hooks
```

## Performance notes

The build splits the heavy stuff — Three.js and the model viewer land in their own `vendor-three` chunk, React in `vendor-react` — so the initial payload stays lean and the 3D bundle only pays its weight when it's actually needed.

## Live demo

Live demo — deploying soon.

## License

Personal project. All product brand names (Microsoft, Adobe, Autodesk, etc.) are trademarks of their respective owners and are referenced here for descriptive purposes only.
