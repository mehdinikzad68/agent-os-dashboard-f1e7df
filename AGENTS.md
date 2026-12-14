# Agent OS architecture

This is a client-only Vite React 18 SPA. `src/main.tsx` owns login, routes and session notifications. `src/components` holds the dashboard views and shared assistant. `public/_redirects` handles deep links.

`Core.tsx` always mounts `public/assets/hologram-reference.jpg` unchanged. The 2720 × 1530 image, 1360 × 765 Three.js relief, SVG curves and additive flow canvas share the same 16:9 bounds. Preserve the full image and the opaque backing under the Cline ring: the source contains an amber lamp at that position. Keep artwork and telemetry distinct. `coreActivity.ts` owns state rules, geometry and flow scheduling. `coreMotion.ts` owns the WebGL2 and 2D painters. Never use gallery fixtures for application state. `visual/` is a standalone development-only Vite entry, not a dashboard route or production build input.

Keep API access in `src/api/client.ts` and document response expectations in `src/api/types.ts`. `src/hooks/useLiveRefresh.ts` guards against out-of-order responses. `src/hooks/useMissions.ts` owns grouping, display names, normalization and sorting. Keep record IDs distinct from optional plan IDs. Extend the adjacent Vitest suites for behavioral changes.

Use strict TypeScript, Persian RTL copy and the shared CSS palette. Keep missing data visibly unavailable, and never synthesize successful states. Only add API operations once their contracts are supplied. Voice and chat must never dispatch owner actions. Do not proxy loopback through a hosted server or embed credentials in build settings.

## Verified Agent OS API mapping

Ground these routes in the read-only `control-service/agent_os/api.py` source. Every `/api/*` request requires a bearer token. Owner credentials have the owner surface; service credentials have reads plus an explicit write allowlist; worker credentials can read only their own job. Keep the health adapter in `src/api/client.ts` and do not infer runtime state from unrelated records.

| Dashboard datum | Route and response contract | Mapping |
| --- | --- | --- |
| Login reachability | `GET /api/status` → `{name, version, executors, db_path, stopped, stop_reason, scheduler}` | Probe only; tokenless 401 or 2xx proves reachability/authentication, not a health payload. |
| Runtime tool state | `GET /api/tools` → `{tools: [{name, status, version, ...}], execution_granted, note}` | Accept only returned tool `name` and `status`, and string `version`. |
| Registered tool records | `GET /api/tools/registry` → `{tools: [{id, name, environment, path, version, confidence, created_at, grants_execution}]}` | Records do not carry runtime status; never turn registration into activity. |
| Connection topology | `GET /api/connections` → `{connections: [{from, to, type, label}, ...]}` | Mission/job/executor graph edges are not provider-health rows; leave `Health.connections` absent. |
| Provider configuration / tests | Owner-only `GET /api/brain/api-panel/connections`; `POST /api/brain/api-panel/connections/{id}/test` | Separate config/test surface; not health telemetry. |
| Brain overview | `GET /api/brain/overview` → `{plans, count, awaiting_acceptance}` | Server SWR-cached plan summary; it does not supply health, seats, active executor or flow direction. |
| Model seats | Owner-only `GET /api/brain/api-panel/seats` → `{seats: [...]}`; `PUT /api/brain/api-panel/seats/{seat}` assigns a route | Separate configuration surface, not consumed by this health adapter; `Health.seats` stays absent. |
| Flow direction / active executor | No compatible fields in the selected health source contracts | Leave unavailable; do not synthesize values. |
| Missions | `GET /api/missions` → `{missions: [{id, title, state, created_at, project_id, project_name, last_activity_at, archived}], count, total}`; planning redispatch and research continuation POST routes exist | `missions()` accepts backend `state` (`draft`/`active`/`closed`) and normalizes it to `status` for the existing grouping and labels. |
| Mission / approval operations | `POST /api/missions`; `POST /api/approvals`; `POST /api/approvals/{id}/decide`; `POST /api/missions/{id}/proposal/approve`; `POST /api/missions/{id}/proposal/request-revision` | Backend routes exist but are not wired into this dashboard by this task. |
| Knowledge | `GET /api/knowledge` → `{documents: [{id, title, revision, updated_at}], vault: {available, name, files: [{path, folder, size, modified}], truncated}}` | The `knowledge()` adapter composes sources from `documents` and `vault.files`; an unavailable vault contributes nothing. |
| Chat / archive | `POST /api/artemis/chat` → reply/provider/model/token/cost object; `POST /api/history/archive` → archive-result object | Existing request payloads remain unchanged. |

`GET /api/health` is absent. `GET /api/tools` and `GET/POST /api/tools/discover` provide discovery/check results, but no tool upgrade, rollback or post-upgrade-test route was found. Do not wire the separately listed seats, mission or approval routes into the dashboard in this task; preserve the existing disabled controls and messages. The health refresh cadence is unchanged; `/api/brain/overview` uses server SWR and has a longer client timeout for its cold computation.
