# Agent OS architecture

This is a client-only Vite React 18 SPA. `src/main.tsx` owns login, routes and session notifications. `src/components` holds the dashboard views and shared assistant. `Core.tsx` samples the supplied, cropped `public/core.webp` into a Three.js relief point cloud; keep the image aspect and mask coordinates aligned. `public/_redirects` handles deep links.

Keep API access in `src/api/client.ts` and document response expectations in `src/api/types.ts`. `src/hooks/useLiveRefresh.ts` guards against out-of-order responses. `src/hooks/useMissions.ts` owns grouping, display names, normalization and sorting. Keep record IDs distinct from optional plan IDs. Extend the adjacent Vitest suites for behavioral changes.

Use strict TypeScript, Persian RTL copy and the shared CSS palette. Keep missing data visibly unavailable, and never synthesize successful states. Only add API operations once their contracts are supplied. Voice and chat must never dispatch owner actions. Do not proxy loopback through a hosted server or embed credentials in build settings.
