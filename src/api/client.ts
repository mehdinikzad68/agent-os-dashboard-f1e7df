import type { Health, Id, Mission } from './types'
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
  timeoutMs = body ? 60000 : 15000,
): Promise<Result> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), probe ? 5000 : timeoutMs)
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
      throw Object.assign(new Error('توکن نامعتبر است یا اعتبار آن پایان یافته است.'), {
        status: response.status,
      })
    }
    if (!response.ok)
      throw Object.assign(
        new Error(
          response.status === 403
            ? 'این عملیات به دسترسی مالک نیاز دارد.'
            : `سرویس ${unavailable} (خطای ${response.status.toLocaleString('fa')})`,
        ),
        { status: response.status },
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isDirection(value: unknown): value is 'input' | 'output' {
  return value === 'input' || value === 'output'
}

function healthFields(source: unknown, result: Health) {
  if (!isRecord(source)) return
  if (result.status === undefined && typeof source.status === 'string') result.status = source.status
  if (result.active_executor === undefined && typeof source.active_executor === 'string')
    result.active_executor = source.active_executor
  if (result.direction === undefined && isDirection(source.direction)) result.direction = source.direction

  if (result.seats === undefined && isRecord(source.seats)) {
    const seats = Object.fromEntries(
      Object.entries(source.seats).filter(
        ([, value]) =>
          typeof value === 'string' ||
          (Array.isArray(value) && value.every((item) => typeof item === 'string')),
      ),
    ) as NonNullable<Health['seats']>
    if (Object.keys(seats).length) result.seats = seats
  }

  if (result.connections === undefined && Array.isArray(source.connections)) {
    const connections = source.connections.flatMap((item) => {
      if (
        !isRecord(item) ||
        typeof item.name !== 'string' ||
        typeof item.provider !== 'string' ||
        typeof item.status !== 'string' ||
        !['undefined', 'string', 'number'].includes(typeof item.rate_limit)
      )
        return []
      return [
        {
          name: item.name,
          provider: item.provider,
          status: item.status,
          ...(isDirection(item.direction) ? { direction: item.direction } : {}),
          ...(typeof item.keyed === 'boolean' ? { keyed: item.keyed } : {}),
          ...(typeof item.rate_limit === 'string' || typeof item.rate_limit === 'number'
            ? { rate_limit: item.rate_limit }
            : {}),
        },
      ]
    })
    // /api/connections currently returns mission/job/executor graph edges,
    // not provider status records; don't turn those edges into fake models.
    if (connections.length) result.connections = connections
  }

  if (result.tools === undefined && Array.isArray(source.tools)) {
    result.tools = source.tools.flatMap((item) => {
      if (!isRecord(item) || typeof item.name !== 'string' || typeof item.status !== 'string')
        return []
      return [
        {
          name: item.name,
          status: item.status,
          ...(typeof item.version === 'string' ? { version: item.version } : {}),
          ...(Array.isArray(item.seats) && item.seats.every((seat) => typeof seat === 'string')
            ? { seats: item.seats }
            : {}),
          ...(isDirection(item.direction) ? { direction: item.direction } : {}),
        },
      ]
    })
  }
}

function httpStatus(error: unknown) {
  return error instanceof Error ? (error as Error & { status?: number }).status : undefined
}

export async function health(): Promise<Health> {
  const paths = [
    { path: 'connections', timeout: 15000 },
    { path: 'tools', timeout: 30000 },
    { path: 'tools/registry', timeout: 15000 },
    { path: 'brain/overview', timeout: 30000 },
  ]
  const responses = await Promise.allSettled(
    paths.map(({ path, timeout }) => request<unknown>(path, undefined, undefined, false, timeout)),
  )
  const failures = responses.flatMap((response) =>
    response.status === 'rejected' ? [response.reason] : [],
  )
  const unauthorized = failures.find((error) => httpStatus(error) === 401)
  if (unauthorized) throw unauthorized
  if (failures.length === responses.length) throw failures[0]

  const result: Health = {}
  for (const response of responses) {
    if (response.status === 'fulfilled') healthFields(response.value, result)
  }
  return result
}

export function list<Item>(result: Item[] | Record<string, Item[]>, field: string): Item[] {
  const rows = Array.isArray(result) ? result : result?.[field]
  if (!Array.isArray(rows)) throw new Error('ساختار پاسخ سرویس شناخته‌شده نیست.')
  return rows
}
function normalizeMission(row: Mission): Mission {
  // The real backend names the field `state` (draft/active/closed);
  // the UI reads `status`. Carry the backend value over, never invent one.
  if (typeof row.status === 'string') return row
  if (typeof row.state === 'string') return { ...row, status: row.state }
  return row
}

export interface KnowledgeSource {
  name?: string
  title?: string
  description?: string
}

export async function knowledge(): Promise<KnowledgeSource[]> {
  const payload = await request<unknown>('knowledge', undefined, undefined, false, 30000)
  // Real backend shape: {documents: [{id, title, revision, updated_at}],
  // vault: {available, name, files: [{path, folder, size, modified}], truncated}}.
  // Compose the page's sources from both; an unavailable vault simply
  // contributes nothing — never fake entries.
  if (!isRecord(payload)) throw new Error('ساختار پاسخ سرویس شناخته‌شده نیست.')
  const sources: KnowledgeSource[] = []
  if (Array.isArray(payload.documents)) {
    for (const doc of payload.documents) {
      if (!isRecord(doc) || typeof doc.title !== 'string') continue
      sources.push({
        title: doc.title,
        ...(typeof doc.revision === 'string' || typeof doc.revision === 'number'
          ? { description: `بازبینی ${doc.revision}` }
          : {}),
      })
    }
  }
  if (isRecord(payload.vault) && Array.isArray(payload.vault.files)) {
    for (const file of payload.vault.files) {
      if (!isRecord(file) || typeof file.path !== 'string') continue
      sources.push({
        name: file.path,
        ...(typeof file.folder === 'string' && file.folder ? { description: file.folder } : {}),
      })
    }
  }
  return sources
}

export async function missions(credential = token()) {
  const rows = list<Mission>(await request('missions', undefined, credential), 'missions').map(
    normalizeMission,
  )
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
