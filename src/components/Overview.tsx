import { useState } from 'react'
import { Link } from 'react-router-dom'
import { list, request, unavailable } from '../api/client'
import type { Health, Connection } from '../api/types'
import { useLiveRefresh } from '../hooks/useLiveRefresh'
import { group, useMissions } from '../hooks/useMissions'
import { Core } from './Core'
import { Feedback, status } from './Missions'

export function useHealth() {
  return useLiveRefresh(async () => {
    const data = await request<Health>('health')
    if (!data || typeof data !== 'object' || Array.isArray(data))
      throw new Error('پاسخ سلامت سامانه معتبر نیست.')
    return {
      status: typeof data.status === 'string' ? data.status : undefined,
      active_executor: typeof data.active_executor === 'string' ? data.active_executor : undefined,
      direction: data.direction === 'input' || data.direction === 'output' ? data.direction : undefined,
      seats: data.seats,
      connections: Array.isArray(data.connections)
        ? data.connections.filter(
            (item) =>
              typeof item?.name === 'string' &&
              typeof item.provider === 'string' &&
              typeof item.status === 'string' &&
              ['undefined', 'string', 'number'].includes(typeof item.rate_limit),
          )
        : undefined,
      tools: Array.isArray(data.tools)
        ? data.tools.filter(
            (item) =>
              typeof item?.name === 'string' &&
              typeof item.status === 'string' &&
              (!item.version || typeof item.version === 'string'),
          )
        : undefined,
    }
  })
}
type Props = { health: ReturnType<typeof useHealth> }
const seats: Record<string, string> = {
  research: 'پژوهش',
  planner: 'برنامه‌ریز',
  executors: 'مجریان',
  judge: 'داور',
  assistant: 'دستیار',
  brain: 'هستهٔ پردازش',
}
function model(value: unknown) {
  return Array.isArray(value)
    ? value.filter((item) => typeof item === 'string').join('، ') || unavailable
    : typeof value === 'string'
      ? value
      : unavailable
}
export function Home({
  health,
  feed,
  listening,
}: Props & { feed: ReturnType<typeof useMissions>; listening: boolean }) {
  const data = health.data
  return (
    <>
      <div className="row">
        <h1>مرکز فرماندهی</h1>
        <Feedback feed={health} />
        <Feedback feed={feed} />
      </div>
      <Core home health={health.stale || health.error ? undefined : data} listening={listening} />
      <div className="grid">
        {[
          ['هستهٔ پردازش', model(data?.seats?.brain)],
          ['مجریان', model(data?.seats?.executors)],
          [
            'مأموریت‌های فعال',
            feed.data ? group(feed.data)[1].length.toLocaleString('fa') : unavailable,
          ],
          ['سلامت سامانه', status(data?.status)],
        ].map(([name, value], index) => (
          <Link to={index === 2 ? '/missions' : '/models'} className="box glass" key={name}>
            {name}
            <small>{value}</small>
          </Link>
        ))}
      </div>
    </>
  )
}
export function Models({ health }: Props) {
  const [query, set] = useState(''),
    [filter, choose] = useState(''),
    [keyed, check] = useState(false)
  const rows = health.data?.connections
  const providers = new Map<string, Connection[]>()
  for (const row of rows ?? []) {
    if (
      !(row.provider + ' ' + row.name).toLowerCase().includes(query.toLowerCase()) ||
      (filter && filter !== row.status) ||
      (keyed && !row.keyed)
    )
      continue
    providers.set(row.provider, [...(providers.get(row.provider) ?? []), row])
  }
  return (
    <>
      <h1>جایگاه مدل‌ها</h1>
      <Feedback feed={health} />
      <div className="grid">
        {Object.entries(seats).map(([key, name]) => (
          <div key={key} className="glass box">
            {name}
            <small>{model(health.data?.seats?.[key])}</small>
            <button disabled>تغییر مدل</button>
          </div>
        ))}
      </div>
      <p>رابط تغییر جایگاه‌ها در دسترس نیست.</p>
      <h2>اتصال‌ها</h2>
      <div className="row">
        <input
          type="search"
          placeholder="جست‌وجوی مدل یا ارائه‌دهنده"
          value={query}
          onChange={(event) => set(event.target.value)}
        />
        <select value={filter} onChange={(event) => choose(event.target.value)}>
          <option value="">همهٔ وضعیت‌ها</option>
          {[...new Set(rows?.map((item) => item.status))].map((value) => (
            <option value={value} key={value}>
              {status(value)}
            </option>
          ))}
        </select>
        <label>
          <input
            type="checkbox"
            checked={keyed}
            onChange={(event) => check(event.target.checked)}
          />
          فقط دارای کلید
        </label>
      </div>
      {!providers.size && <p>{rows ? 'اتصالی یافت نشد.' : 'اطلاعات اتصال‌ها در دسترس نیست.'}</p>}
      {[...providers].map(([provider, items]) => {
        const duplicates = items.length - new Set(items.map((item) => item.name)).size
        const inactive = items.filter((item) =>
          ['error', 'inactive', 'offline', 'failed'].includes(item.status),
        )
        const render = (item: Connection, index: number) => (
          <div className="mission" key={index}>
            {item.name} · {status(item.status)} · سقف درخواست: {item.rate_limit ?? unavailable}
          </div>
        )
        return (
          <details className="glass" key={provider} open={items.length > inactive.length}>
            <summary>
              {provider} · {items.length.toLocaleString('fa')} اتصال ·{' '}
              {duplicates.toLocaleString('fa')} تکراری
            </summary>
            {items.filter((item) => !inactive.includes(item)).map(render)}
            {!!inactive.length && (
              <details>
                <summary>غیرفعال و خطادار ({inactive.length.toLocaleString('fa')})</summary>
                {inactive.map(render)}
              </details>
            )}
          </details>
        )
      })}
    </>
  )
}
const catalog: Record<string, Record<string, string>> = {
  'ابزارهای اجرا': {
    opencode: 'اجرای وظایف برنامه‌نویسی',
    claude: 'تحلیل و ویرایش کد',
    cline: 'اجرای وظایف در ویرایشگر',
    crush: 'برنامه‌نویسی در پایانه',
    codex: 'توسعه و بازبینی کد',
  },
  'محیط‌های اجرا': {
    python: 'اجرای اسکریپت‌های پایتون',
    node: 'اجرای جاوااسکریپت',
    docker: 'اجرای محیط‌های جداگانه',
    git: 'مدیریت نسخه‌های کد',
  },
  'ابزارهای ویندوز': { PowerShell: 'اجرای فرمان‌های ویندوز', WSL: 'اجرای محیط لینوکس در ویندوز' },
}
export function Tools({ health }: Props) {
  return (
    <>
      <h1>ابزارها</h1>
      <Feedback feed={health} />
      <p>
        رابط بررسی نسخه، ارتقا و بازگردانی در دسترس نیست. فهرست زیر نشان‌دهندهٔ نصب ابزارها نیست.
      </p>
      {Object.entries(catalog).map(([section, tools]) => (
        <section key={section}>
          <h2>{section}</h2>
          <div className="grid">
            {Object.entries(tools).map(([name, use]) => {
              const tool = health.data?.tools?.find(
                (item) => item.name.toLowerCase() === name.toLowerCase(),
              )
              return (
                <div className="glass box" key={name}>
                  <strong>{name}</strong>
                  <p>{use}</p>
                  <small>
                    نسخه: {tool?.version || unavailable} · {status(tool?.status)}
                  </small>
                  <small>جایگاه‌ها: {model(tool?.seats)}</small>
                  <button disabled>بررسی به‌روزرسانی</button>
                </div>
              )
            })}
          </div>
        </section>
      ))}
    </>
  )
}
export function Knowledge() {
  const feed = useLiveRefresh(async () =>
    list<string | { name?: string; title?: string; description?: string }>(
      await request('knowledge'),
      'sources',
    ),
  )
  return (
    <>
      <h1>منابع دانش</h1>
      <p>Hermes-Vault-Core · فقط خواندنی</p>
      <Feedback feed={feed} />
      {feed.data?.length === 0 && <p>منبعی ثبت نشده است.</p>}
      {feed.data?.map((source, index) => (
        <div key={index} className="glass box">
          {typeof source === 'string' ? (
            source
          ) : (
            <>
              {source.title || source.name || unavailable}
              <p>{source.description}</p>
            </>
          )}
        </div>
      ))}
    </>
  )
}
