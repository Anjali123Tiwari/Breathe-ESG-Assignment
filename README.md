<!--- Updated README: clearer project overview + quickstart --->

# BreatheESG — Assignment

A modern React + Vite starter for the BreatheESG assignment. This repository demonstrates a responsive dashboard UI built with TypeScript, Tailwind CSS, and the shadcn component system.

Why this repo: it provides an extensible UI scaffold focused on metrics, uploads, and review workflows — ideal for prototyping ESG dashboards and integrations.

## Quick Start

1. Install dependencies

```bash
npm install
```

2. Run development server (hot reload)

```bash
npm run dev
```

3. Build for production

```bash
npm run build
```

4. Preview a production build locally

```bash
npm run preview
```

Notes: Node.js 18+ and npm (or pnpm/yarn) are recommended.

## Available scripts

- `dev` — start Vite dev server
- `build` — production build
- `build:dev` — build with development mode
- `preview` — locally preview production build
- `lint` — run ESLint across the project

Run any script with `npm run <script>`.

## Architecture & Key Files

- `src/main.tsx` — app entry
- `src/App.tsx` — top-level routing and layout
- `src/components/layout` — `AppLayout`, `Sidebar`, `TopBar`
- `src/components/features` — feature-specific components like `MetricCard`
- `src/pages` — route pages (Dashboard, Upload, Sources, ReviewQueue, etc.)
- `src/lib` — helpers and mock data

Explore the folder structure in the `src` directory to find UI building blocks and pages.

## Tech Stack

- Vite + React + TypeScript
- Tailwind CSS with `tailwind.config.ts`
- shadcn UI primitives + Radix components
- State + data: `zustand`, `@tanstack/react-query` (included)

## Design & Conventions

- Utility-first styling with Tailwind. Follow `src/components/ui` primitives for consistent UI patterns.
- Prefer small, composable components — see `MetricCard.tsx` and `StatusBadge.tsx` as examples.

## Contributing

1. Fork the repo and create a feature branch.
2. Keep changes focused and add README/usage notes for any new features.
3. Run `npm run lint` and ensure builds succeed.

## Troubleshooting

- If you run into missing types, run `npm install` and restart the dev server.
- ESLint: `npm run lint` will point out obvious issues.

## License

This assignment repo is provided for evaluation and learning. Check with the project owner for licensing.

---

View the app entry at `src/main.tsx` and the primary layout at `src/components/layout/AppLayout.tsx` to get started.
