import type { Id, Mission } from './types'
export const base = (import.meta.env.VITE_AGENT_OS_API_URL || 'http://127.0.0.1:8470').replace(
  /\/+$/,
  '',
)
const key = 'agent_os_token'
export const token = () => sessionStorage.getItem(key) || localStorage.getItem(key)
export function save(value?: string, remember = false) {
  sessionStorage.removeItem(key)
  localStorage.removeItem(key)
  if (value) (remember ? localStorage : sessionStorage).setItem(key, value)
}
export const unavailable = 'در دسترس نیست'
export async function request<Result>(
  path: string,
  body?: unknown,
  credential = token(),
  probe = false,
): Promise<Result> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), probe ? 5000 : body ? 60000 : 15000)
  try {
    const response = await fetch(base + '/api/' + path, {
      method: body === undefined ? 'GET' : 'POST',
      redirect: 'error',
      cache: 'no-store',
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        ...(credential ? { Authorization: `Bearer ${credential}` } : {}),
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: JSON.stringify(body),
    })
    if (probe && (response.status === 401 || response.ok)) return true as Result
    if (response.status === 401) {
      if (credential && token() === credential) {
        save()
        window.dispatchEvent(new Event('expired'))
      }
      throw new Error('توکن نامعتبر است یا اعتبار آن پایان یافته است.')
    }
    if (!response.ok)
      throw new Error(
        response.status === 403
          ? 'این عملیات به دسترسی مالک نیاز دارد.'
          : `سرویس ${unavailable} (خطای ${response.status.toLocaleString('fa')})`,
      )
    const text = await response.text()
    if (!text && body !== undefined) return undefined as Result
    return JSON.parse(text) as Result
  } catch (error) {
    if (error instanceof SyntaxError) throw new Error('پاسخ سرویس معتبر نیست.')
    if (controller.signal.aborted || error instanceof TypeError)
      throw new Error('ارتباط با سرویس برقرار نشد. اتصال و نشانی سرویس را بررسی کنید.')
    throw error
  } finally {
    clearTimeout(timer)
  }
}
export function list<Item>(result: Item[] | Record<string, Item[]>, field: string): Item[] {
  const rows = Array.isArray(result) ? result : result?.[field]
  if (!Array.isArray(rows)) throw new Error('ساختار پاسخ سرویس شناخته‌شده نیست.')
  return rows
}
export async function missions(credential = token()) {
  const rows = list<Mission>(await request('missions', undefined, credential), 'missions')
  if (
    rows.some(
      (row) =>
        row?.id == null ||
        !['string', 'number'].includes(typeof row.id) ||
        typeof row.status !== 'string' ||
        [row.title, row.title_fa].some((value) => value != null && typeof value !== 'string'),
    )
  )
    throw new Error('اطلاعات مأموریت ناقص است.')
  return rows
}
export const archive = (ids: Id[], reason: string) => request('history/archive', { ids, reason })
