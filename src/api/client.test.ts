import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { archive, base, health, knowledge, missions, request, save, token } from './client'

function storage() {
  const values = new Map<string, string>()
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  }
}
const fetcher = vi.fn<typeof fetch>()
beforeEach(() => {
  vi.stubGlobal('sessionStorage', storage())
  vi.stubGlobal('localStorage', storage())
  vi.stubGlobal('window', new EventTarget())
  vi.stubGlobal('fetch', fetcher)
})
afterEach(() => {
  vi.unstubAllGlobals()
  fetcher.mockReset()
})
it('sends the session credential and one atomic archive request', async () => {
  const value = crypto.randomUUID()
  save(value)
  expect(localStorage.getItem('agent_os_token')).toBeNull()
  fetcher.mockResolvedValue(new Response(null, { status: 204 }))
  await archive([0, 'row'], 'پایان کار')
  expect(fetcher).toHaveBeenCalledTimes(1)
  expect(fetcher).toHaveBeenCalledWith(
    base + '/api/history/archive',
    expect.objectContaining({
      method: 'POST',
      headers: expect.objectContaining({ Authorization: `Bearer ${value}` }),
      body: JSON.stringify({ ids: [0, 'row'], reason: 'پایان کار' }),
    }),
  )
})
it('accepts a tokenless probe challenge but expires authenticated requests', async () => {
  const expired = vi.fn()
  window.addEventListener('expired', expired)
  const value = crypto.randomUUID()
  save(value, true)
  expect(sessionStorage.getItem('agent_os_token')).toBeNull()
  fetcher.mockImplementation(async () => new Response(null, { status: 401 }))
  expect(await request('status', undefined, null, true)).toBe(true)
  expect(fetcher.mock.calls[0][1]?.headers).not.toHaveProperty('Authorization')
  expect(token()).toBe(value)
  await expect(missions()).rejects.toThrow('توکن')
  expect(expired).toHaveBeenCalledOnce()
  expect(token()).toBeNull()
})

function mockHealth(responses: Record<string, unknown | Response | Error>) {
  fetcher.mockImplementation(async (input) => {
    const path = new URL(String(input)).pathname.replace('/api/', '')
    const response = responses[path]
    if (response instanceof Error) throw response
    if (response instanceof Response) return response
    return Response.json(response)
  })
}

it('composes health from real backend routes and keeps only compatible live tool data', async () => {
  mockHealth({
    connections: {
      connections: [{ from: 'job-1', to: 'claude', type: 'job-executor', label: 'claude' }],
    },
    tools: {
      tools: [
        { name: 'opencode', status: 'available', version: '1.2.3' },
        { name: 'hermes', status: 'manual', version: null },
        { name: 'invalid-without-status' },
      ],
    },
    'tools/registry': {
      tools: [{ id: 'tool-1', name: 'opencode', version: '1.2.2', confidence: 'exact' }],
    },
    'brain/overview': { plans: [], count: 0, awaiting_acceptance: 0 },
  })

  await expect(health()).resolves.toEqual({
    tools: [
      { name: 'opencode', status: 'available', version: '1.2.3' },
      { name: 'hermes', status: 'manual' },
    ],
  })
  expect(fetcher).toHaveBeenCalledTimes(4)
  expect(fetcher.mock.calls.map(([input]) => new URL(String(input)).pathname)).toEqual(
    expect.arrayContaining([
      '/api/connections',
      '/api/tools',
      '/api/tools/registry',
      '/api/brain/overview',
    ]),
  )
})

it('keeps usable health fields when one source is temporarily unavailable', async () => {
  mockHealth({
    connections: new Response(null, { status: 503 }),
    tools: { tools: [{ name: 'codex', status: 'available', version: null }] },
    'tools/registry': { tools: [] },
    'brain/overview': { plans: [], count: 0 },
  })

  await expect(health()).resolves.toEqual({
    tools: [{ name: 'codex', status: 'available' }],
  })
})

it('propagates authorization failures from health sources', async () => {
  fetcher.mockResolvedValue(new Response(null, { status: 401 }))

  await expect(health()).rejects.toMatchObject({ status: 401 })
})

it('rejects health when every backend source is unreachable', async () => {
  fetcher.mockRejectedValue(new TypeError('Failed to fetch'))

  await expect(health()).rejects.toThrow('ارتباط با سرویس برقرار نشد')
})
it('reports malformed and unreachable responses instead of an empty list', async () => {
  fetcher.mockResolvedValueOnce(Response.json({})).mockRejectedValueOnce(new TypeError())
  await expect(missions()).rejects.toThrow('ساختار')
  await expect(missions()).rejects.toThrow('ارتباط')
})

it('accepts the backend mission state field and normalizes it to status', async () => {
  fetcher.mockResolvedValueOnce(
    Response.json({
      missions: [
        { id: 'm-1', title: 'First', state: 'active' },
        { id: 'm-2', title: 'Second', state: 'draft' },
        { id: 'm-3', title: 'Third', state: 'closed' },
        { id: 'm-4', title: 'Fourth', status: 'active' },
      ],
      count: 4,
      total: 4,
    }),
  )
  await expect(missions()).resolves.toEqual([
    { id: 'm-1', title: 'First', state: 'active', status: 'active' },
    { id: 'm-2', title: 'Second', state: 'draft', status: 'draft' },
    { id: 'm-3', title: 'Third', state: 'closed', status: 'closed' },
    { id: 'm-4', title: 'Fourth', status: 'active' },
  ])
})

it('rejects mission rows with neither a status nor a state', async () => {
  fetcher.mockResolvedValueOnce(Response.json({ missions: [{ id: 'm-1', title: 'No state' }] }))
  await expect(missions()).rejects.toThrow('اطلاعات مأموریت ناقص است.')
})

it('composes knowledge sources from documents and vault files', async () => {
  fetcher.mockResolvedValueOnce(
    Response.json({
      documents: [
        { id: 'd-1', title: 'Hermes Guide', revision: 3, updated_at: '2026-12-01T00:00:00Z' },
      ],
      vault: {
        available: true,
        name: 'Hermes-Vault-Core',
        files: [
          {
            path: 'Artemis/README.md',
            folder: 'Artemis',
            size: 120,
            modified: '2026-12-01T00:00:00Z',
          },
        ],
        truncated: false,
      },
    }),
  )
  await expect(knowledge()).resolves.toEqual([
    { title: 'Hermes Guide', description: 'بازبینی 3' },
    { name: 'Artemis/README.md', description: 'Artemis' },
  ])
})

it('shows documents alone when the vault is unavailable', async () => {
  fetcher.mockResolvedValueOnce(
    Response.json({
      documents: [{ id: 'd-1', title: 'Hermes Guide', revision: 'v3' }],
      vault: { available: false, name: null, files: [], truncated: false },
    }),
  )
  await expect(knowledge()).resolves.toEqual([{ title: 'Hermes Guide', description: 'بازبینی v3' }])
})

it('rejects a knowledge payload that is not a record', async () => {
  fetcher.mockResolvedValueOnce(Response.json(['not', 'a', 'record']))
  await expect(knowledge()).rejects.toThrow('ساختار پاسخ سرویس شناخته‌شده نیست.')
})
