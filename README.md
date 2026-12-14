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

Requests go from the browser directly to the configured origin. Loopback means the **viewer's** computer. Allow the exact trusted frontend origin at the backend, with OPTIONS preflight, GET, POST, Authorization and Content-Type. Browser private-network permissions or mixed-content rules can block a hosted frontend; use the local Vite origin if necessary. Use HTTPS for non-loopback connections. The login connectivity probe calls `GET /api/status`; a tokenless 401 proves reachability/authentication only. Authenticated 401s end the session. The browser's speech recognition may process audio remotely and requires microphone permission; speech output depends on installed Persian voices.

The API adapter is grounded in `control-service/agent_os/api.py`. All `/api/*` routes require a bearer token; the owner credential is the full owner surface, service credentials have read access plus a write allowlist, and worker credentials can read only their own job. The `/api/brain/overview` route uses server-side stale-while-revalidate; the client gives it up to 30 seconds for a cold first computation. The existing refresh cadence is unchanged.

| Dashboard datum | Verified backend route and response | Adapter behavior |
| --- | --- | --- |
| Login reachability | `GET /api/status` → `{name, version, executors, db_path, stopped, stop_reason, scheduler}` | Probe only; tokenless 401 or 2xx means reachable. Does not populate `Health`. |
| Runtime tool state | `GET /api/tools` → `{tools: [{name, status, version, ...}], execution_granted, note}` | Maps only tool rows with real `name` and `status`; `version` is included only when a string. |
| Registered tool records | `GET /api/tools/registry` → `{tools: [{id, name, environment, path, version, confidence, created_at, grants_execution}]}` | Registry records have no runtime status and do not create activity. |
| Connection topology | `GET /api/connections` → `{connections: [{from, to, type, label}, ...]}` | These are mission/job/executor graph edges, not provider-health records; omitted from `Health.connections`. |
| Provider configuration | Owner-only `GET /api/brain/api-panel/connections`; test action `POST /api/brain/api-panel/connections/{id}/test` | Separate configuration/test API; not used as continuous health telemetry here. |
| Brain overview | `GET /api/brain/overview` → `{plans, count, awaiting_acceptance}` | Cached plan summary; contains no health, seat, active-executor or direction field. |
| Model seats | Owner-only `GET /api/brain/api-panel/seats` → `{seats: [...]}`; assignment uses `PUT /api/brain/api-panel/seats/{seat}` | Separate configuration surface; not used by this health adapter, so `Health.seats` remains absent. |
| Flow direction / active executor | No compatible field in the selected health response contracts | Left unavailable; no synthetic values. |
| Missions | `GET /api/missions` → `{missions: [{id, title, state, created_at, project_id, project_name, last_activity_at, archived}], count, total}`; planning redispatch and research continuation POST routes are defined | Rows provide `state` (`draft`/`active`/`closed`); `missions()` normalizes it to `status` for the existing grouping and labels, without inventing values. |
| Mission / approval controls | `POST /api/missions` creates a mission; `POST /api/approvals` and `/api/approvals/{id}/decide`; `POST /api/missions/{id}/proposal/approve` and `/proposal/request-revision` | These routes exist in `api.py` but this patch does not wire them into dashboard controls. |
| Knowledge | `GET /api/knowledge` → `{documents: [{id, title, revision, updated_at}], vault: {available, name, files: [{path, folder, size, modified}], truncated}}` | The `knowledge()` adapter composes the page's sources from `documents` (title + revision) and `vault.files` (path + folder); an unavailable vault contributes nothing. |
| Chat and archive | `POST /api/artemis/chat` → reply/provider/model/token/cost fields; `POST /api/history/archive` → archive result object | Existing request bodies remain `{message}` and `{ids, reason}` respectively. |

`GET /api/health` is not defined by the backend. Tool discovery/check routes exist (`GET /api/tools`, `GET/POST /api/tools/discover`), but no tool upgrade, rollback or post-upgrade-test route was found. The model-seat, mission and approval routes above remain unwired in this dashboard as requested; the disabled controls and their current messages are unchanged. Voice requests stop at read-back and manual copy. Notifications reflect session-only mission changes and request failures; deleting them does not modify backend history.
