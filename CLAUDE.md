# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Critical: Next.js Version

This project uses **Next.js 16.4.6** with **React 19.3.0** — a version with breaking changes vs. older Next.js. **Before writing any code, read the relevant guide in `node_modules/next/dist/docs/`**. APIs, conventions, and types differ from training data (e.g., `LayoutProps<"/">` instead of standard `{ children: React.ReactNode }`).

## Commands

```bash
npm run dev      # dev server with Turbopack
npm run build    # production build
npm run lint     # eslint
```

## Architecture

- **App Router** at `app/` — layouts, pages, server/client components follow `node_modules/next/dist/docs/01-app/` conventions
- **CSS**: Tailwind 4.3.3 via `@tailwindcss/turbopack` loader — no `tailwind.config.js`, configured through the loader in `next.config.ts`
- **next.config.ts** enables: `cacheComponents`, `partialPrefetching`, `agentFeedback` (experimental)

## Methodology

Uses **Spec Driven Design** via `/spec` and `/spec-impl` skills from `Klerith/fernando-skills`. Feature work starts with a spec before implementation.
