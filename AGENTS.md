# Agent OS architecture

This is a client-only Vite React 18 SPA. `src/main.tsx` owns login, routes and session notifications. `src/components` holds the dashboard views and shared assistant. `public/_redirects` handles deep links.

`Core.tsx` always mounts `public/assets/hologram-reference.jpg` unchanged. The 2720 × 1530 image, 1360 × 765 Three.js relief, SVG curves and additive flow canvas share the same 16:9 bounds. Preserve the full image and the opaque backing under the Cline ring: the source contains an amber lamp at that position. Keep artwork and telemetry distinct. `coreActivity.ts` owns state rules, geometry and flow scheduling. `coreMotion.ts` owns the WebGL2 and 2D painters. Never use gallery fixtures for application state. `visual/` is a standalone development-only Vite entry, not a dashboard route or production build input.

Keep API access in `src/api/client.ts` and document response expectations in `src/api/types.ts`. `src/hooks/useLiveRefresh.ts` guards against out-of-order responses. `src/hooks/useMissions.ts` owns grouping, display names, normalization and sorting. Keep record IDs distinct from optional plan IDs. Extend the adjacent Vitest suites for behavioral changes.

Use strict TypeScript, Persian RTL copy and the shared CSS palette. Keep missing data visibly unavailable, and never synthesize successful states. Only add API operations once their contracts are supplied. Voice and chat must never dispatch owner actions. Do not proxy loopback through a hosted server or embed credentials in build settings.
