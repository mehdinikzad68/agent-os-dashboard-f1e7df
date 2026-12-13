import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { archive, base, missions, request, save, token } from './client'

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
  expect(await request('health', undefined, null, true)).toBe(true)
  expect(fetcher.mock.calls[0][1]?.headers).not.toHaveProperty('Authorization')
  expect(token()).toBe(value)
  await expect(missions()).rejects.toThrow('توکن')
  expect(expired).toHaveBeenCalledOnce()
  expect(token()).toBeNull()
})
it('reports malformed and unreachable responses instead of an empty list', async () => {
  fetcher.mockResolvedValueOnce(Response.json({})).mockRejectedValueOnce(new TypeError())
  await expect(missions()).rejects.toThrow('ساختار')
  await expect(missions()).rejects.toThrow('ارتباط')
})
