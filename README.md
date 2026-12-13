# Agent OS

Desktop Persian RTL mission control for the local Agent OS service. The client uses React 18, strict TypeScript, Vite, Three.js, Vazirmatn and Vitest. It includes no backend or simulated runtime records.

## Run locally

Use Node 22 and start your own Agent OS service. Run `npm install && npm run dev` and open the local URL printed by Vite. Enter a token issued by the service. Sign-in requires a successful mission list response. The default storage is sessionStorage; remembering the token opts into localStorage. Sign out to clear both. Never put a bearer credential in a Vite variable.

Optional `.env.local` settings, read at startup/build time:

- `VITE_AGENT_OS_API_URL`: API origin without `/api`; defaults to `http://127.0.0.1:8470`.
- `VITE_AGENT_OS_HANDS_FREE`: set to `true` to expose opt-in continuous listening with the wake word آرتمیس. Off by default.

`npm test` runs the client, mission, hologram fallback and activity tests. `npm run build` type-checks and produces `dist`. Netlify serves this directory with SPA fallback routes.

## Hologram and live activity

The base photo is the full uploaded 2720 × 1530 JPEG. The image remains mounted beneath an optional WebGL2 relief. Only the relief responds to drag and pointer motion. Reduced motion disables the relief, ring animations and particle canvas. Home overlays six indicators; the other symbols are part of the photograph, not independent status indicators. Cline covers the original amber light. Focus or hover a ring to see its name and state.

The client reads the existing health response. Tool status takes precedence over matching connection status. Explicit failure, disconnection, idle and queue states take precedence over `active_executor`. Missing or stale health does not produce activity. An optional `direction` of `input` or `output` on a tool or connection selects the travel direction. A top-level direction applies only to the active executor. When activity is reported without direction, opposing dots indicate activity without asserting a measured one-way transfer. No transfer volume is inferred.

## Visual review

With Vite running locally, open `/visual/index.html`. This isolated review page uses test fixtures and the real scene components, not the authenticated dashboard or a backend. It shows the reference and rendered scene side by side, the five node states, and fixed frames at 100, 480 and 860 ms. Follow the upper-left cyan dots from OpenCode toward the center and the upper-right dots from the center to Codex. The live preview heading identifies whether the relief initialized. The page is not shipped in `dist`.

For paired headless captures, use a WebGL2-capable Chrome installation with reduced motion off. Adjust the executable and local port as needed:

```sh
chrome --headless --window-size=1920,1320 --virtual-time-budget=5000 --screenshot=scene-on.png http://localhost:5173/visual/index.html
chrome --headless --disable-webgl --window-size=1920,1320 --virtual-time-budget=5000 --screenshot=scene-off.png http://localhost:5173/visual/index.html
```

Check that the first heading indicates three-dimensional relief and the second indicates a static photo. Compare the facial outline, brain, chest and pedestal at the same scale. Expected intentional differences from the reference are the edge fade, the six status overlays and their links, active labels and the optional additive relief. Confirm the lamp stays covered even in the offline state. With reduced motion enabled, the scene should retain the image and statuses without any motion. Also inspect `/` after signing in against your own service to verify real telemetry.

## Connectivity and data

Requests go from the browser directly to the configured origin. Loopback means the **viewer's** computer. Allow the exact trusted frontend origin at the backend, with OPTIONS preflight, GET, POST, Authorization and Content-Type. Browser private-network permissions or mixed-content rules can block a hosted frontend; use the local Vite origin if necessary. Use HTTPS for non-loopback connections. A tokenless health challenge indicates reachability only. Authenticated 401s end the session. The browser's speech recognition may process audio remotely and requires microphone permission; speech output depends on installed Persian voices.

Response schemas were not supplied. See `src/api/types.ts` for assumptions. Mission lists accept arrays or `{missions: [...]}` with `id` and `status`; details accept a record or `{mission: ...}`. Knowledge accepts an array or `{sources: [...]}`. Chat sends `{message}` with the current route and accepts `reply`, `answer` or `message` plus `model`. The chat server must enforce explanation-only permissions. Archive posts one `{ids, reason}` request using mission IDs, never plan IDs. Planning redispatch and research continuation send an empty object. The server must enforce owner authorization and archive atomicity.

Health may optionally expose `seats`, `connections`, `active_executor` and `tools`. The tool catalog describes supported names, not installation status. No API was specified for changing seats, checking/upgrading/rolling back tools or running post-upgrade tests, mission creation, approval or revision. These cannot execute. Voice requests stop at read-back and manual copy. Notifications reflect session-only mission changes and request failures; deleting them does not modify backend history.
