# Agent OS

Desktop Persian RTL mission control for the local Agent OS service. The client uses React 18, strict TypeScript, Vite, Three.js, Vazirmatn and Vitest. It includes no backend or simulated runtime records.

## Run locally

Use Node 22 and start your own Agent OS service. Run `npm install && npm run dev` and open the local URL printed by Vite. Enter a token issued by the service. Sign-in requires a successful mission list response. The default storage is sessionStorage; remembering the token opts into localStorage. Sign out to clear both. Never put a bearer credential in a Vite variable.

Optional `.env.local` settings, read at startup/build time:

- `VITE_AGENT_OS_API_URL`: API origin without `/api`; defaults to `http://127.0.0.1:8470`.
- `VITE_AGENT_OS_HANDS_FREE`: set to `true` to expose opt-in continuous listening with the wake word آرتمیس. Off by default.

`npm test` runs the client and mission tests. `npm run build` type-checks and produces `dist`. Netlify serves this directory with SPA fallback routes.

## Connectivity and data

Requests go from the browser directly to the configured origin. Loopback means the **viewer's** computer. Allow the exact trusted frontend origin at the backend, with OPTIONS preflight, GET, POST, Authorization and Content-Type. Browser private-network permissions or mixed-content rules can block a hosted frontend; use the local Vite origin if necessary. Use HTTPS for non-loopback connections. A tokenless health challenge indicates reachability only. Authenticated 401s end the session. The browser's speech recognition may process audio remotely and requires microphone permission; speech output depends on installed Persian voices.

Response schemas were not supplied. See `src/api/types.ts` for assumptions. Mission lists accept arrays or `{missions: [...]}` with `id` and `status`; details accept a record or `{mission: ...}`. Knowledge accepts an array or `{sources: [...]}`. Chat sends `{message}` with the current route and accepts `reply`, `answer` or `message` plus `model`. The chat server must enforce explanation-only permissions. Archive posts one `{ids, reason}` request using mission IDs, never plan IDs. Planning redispatch and research continuation send an empty object. The server must enforce owner authorization and archive atomicity.

Health may optionally expose `seats`, `connections`, `active_executor` and `tools`. The tool catalog describes supported names, not installation status. No API was specified for changing seats, checking/upgrading/rolling back tools or running post-upgrade tests, mission creation, approval or revision. These cannot execute. Voice requests stop at read-back and manual copy. Notifications reflect session-only mission changes and request failures; deleting them does not modify backend history.
