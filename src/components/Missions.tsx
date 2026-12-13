import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Archive, RefreshCw, Volume2 } from 'lucide-react'
import { archive, request, unavailable } from '../api/client'
import type { Entry, Id, Mission } from '../api/types'
import { activity, group, groups, title, useMissions } from '../hooks/useMissions'
import { useLiveRefresh } from '../hooks/useLiveRefresh'

const labels: Record<string, string> = {
  running: 'در حال اجرا',
  active: 'فعال',
  inactive: 'غیرفعال',
  available: 'آماده',
  ready: 'آماده',
  healthy: 'سالم',
  ok: 'سالم',
  online: 'برخط',
  offline: 'قطع ارتباط',
  error: 'خطا',
  failed: 'ناموفق',
  completed: 'تکمیل‌شده',
  closed: 'بسته‌شده',
  queued: 'در صف',
  draft: 'پیش‌نویس',
  planning: 'در حال برنامه‌ریزی',
  researching: 'در حال پژوهش',
  pending: 'در انتظار',
  awaiting_approval: 'در انتظار تأیید',
  needs_decision: 'نیازمند تصمیم',
  archived: 'بایگانی‌شده',
  in_progress: 'در حال انجام',
  executing: 'در حال اجرا',
  done: 'انجام‌شده',
  cancelled: 'لغوشده',
  succeeded: 'موفق',
  installed: 'نصب‌شده',
  missing: 'نصب‌نشده',
}
export const status = (value?: string) =>
  value ? labels[value.toLowerCase()] || `وضعیت گزارش‌شده: ${value}` : unavailable
const date = (value?: string) =>
  value && Number.isFinite(Date.parse(value))
    ? new Date(value).toLocaleString('fa-IR', { dateStyle: 'medium', timeStyle: 'short' })
    : 'زمان نامشخص'
export function Feedback({
  feed,
}: {
  feed: { loading: boolean; error?: string; stale: boolean; refresh: () => void }
}) {
  return (
    <div className="row">
      <button title="تازه‌سازی" onClick={feed.refresh} disabled={feed.loading}>
        <RefreshCw size={17} className={feed.loading ? 'spin' : ''} />
      </button>
      {feed.loading ? 'در حال دریافت…' : feed.error}
      {feed.stale && <span className="warn">داده‌های زنده به‌روز نیستند</span>}
    </div>
  )
}
function Action({
  label,
  perform,
  reason = false,
}: {
  label: string
  perform: (note: string) => Promise<unknown>
  reason?: boolean
}) {
  const [busy, set] = useState(false),
    [message, report] = useState('')
  return (
    <div>
      <button
        className="outline"
        disabled={busy}
        onClick={async () => {
          const note = reason ? prompt('دلیل بایگانی را وارد کنید:')?.trim() : ''
          if (
            (reason && !note) ||
            !confirm(`آیا به‌عنوان مالک، عملیات «${label}» را تأیید می‌کنید؟`)
          )
            return
          set(true)
          report('')
          try {
            await perform(note || '')
            report('درخواست پذیرفته شد.')
          } catch (error) {
            report((error as Error).message)
          } finally {
            set(false)
          }
        }}
      >
        {reason && <Archive size={16} />}
        {busy ? 'در حال ارسال…' : label}
      </button>
      <small role="status">{message}</small>
    </div>
  )
}
export function Missions({ feed }: { feed: ReturnType<typeof useMissions> }) {
  const [query, search] = useState(''),
    [selected, select] = useState<Id[]>([]),
    [all, expand] = useState(false)
  const chosen = selected.filter((id) => feed.data?.some((row) => row.id === id))
  const sections = group(feed.data ?? [], query)
  return (
    <>
      <h1>مأموریت‌ها</h1>
      <div className="row">
        <input
          type="search"
          placeholder="جست‌وجوی عنوان یا شناسهٔ طرح"
          value={query}
          onChange={(event) => search(event.target.value)}
        />
        <Feedback feed={feed} />
        {!!chosen.length && (
          <Action
            label={`بایگانی ${chosen.length.toLocaleString('fa')} مأموریت`}
            reason
            perform={async (note) => {
              await archive(chosen, note)
              select([])
              await feed.refresh()
            }}
          />
        )}
      </div>
      {feed.data && !sections.some((section) => section.length) && <p>مأموریتی یافت نشد.</p>}
      {sections.map(
        (rows, index) =>
          rows.length > 0 && (
            <details className="glass" key={index} open={index < 2 || !!query}>
              <summary>
                {groups[index]} · {rows.length.toLocaleString('fa')}
              </summary>
              {rows.slice(0, index === 1 && !all ? 5 : undefined).map((row) => (
                <div key={row.id} className="mission">
                  <input
                    type="checkbox"
                    aria-label={`انتخاب ${title(row)}`}
                    checked={chosen.includes(row.id)}
                    onChange={(event) =>
                      select(
                        event.target.checked
                          ? [...chosen, row.id]
                          : chosen.filter((id) => id !== row.id),
                      )
                    }
                  />
                  <Link to={`/missions/${encodeURIComponent(row.id)}`}>
                    <div>
                      {title(row)}
                      <small>
                        {row.plan_id != null ? `طرح: ${row.plan_id} · ` : ''}
                        {date(activity(row))}
                      </small>
                    </div>
                    <span>{status(row.status)}</span>
                  </Link>
                </div>
              ))}
              {index === 1 && rows.length > 5 && (
                <button onClick={() => expand(!all)}>{all ? 'نمایش کمتر' : 'نمایش همه'}</button>
              )}
            </details>
          ),
      )}
    </>
  )
}
export function speak(text: string) {
  if (!window.speechSynthesis) return alert('خواندن صوتی در دسترس نیست.')
  speechSynthesis.cancel()
  const speech = new SpeechSynthesisUtterance(text)
  speech.lang = 'fa-IR'
  speechSynthesis.speak(speech)
}
function entries(rows?: Entry[]) {
  return rows?.length ? (
    rows.map((item, index) => (
      <p key={index}>
        {typeof item === 'string' ? item : item.title || item.message || item.description}{' '}
        {item.status && status(item.status)} {item.timestamp && date(item.timestamp)}
      </p>
    ))
  ) : (
    <p>{unavailable}</p>
  )
}
function Elapsed({ mission }: { mission: Mission }) {
  const [now, tick] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  const job = mission.job
  const end = job?.finished_at
    ? Date.parse(job.finished_at)
    : group([mission])[1].length
      ? now
      : NaN
  const seconds =
    job?.elapsed_seconds ?? Math.floor((end - Date.parse(job?.started_at || '')) / 1000)
  return (
    <>
      زمان سپری‌شده:{' '}
      {Number.isFinite(seconds) && seconds >= 0
        ? `${seconds.toLocaleString('fa')} ثانیه`
        : unavailable}
    </>
  )
}
export function Detail({ reload }: { reload: () => void }) {
  const { id } = useParams(),
    path = `missions/${encodeURIComponent(id!)}`
  const feed = useLiveRefresh(async () => {
    const result = await request<Mission | { mission: Mission }>(path)
    const record = 'mission' in result ? result.mission : result
    if (String(record.id) !== id || !record.status) throw new Error('اطلاعات مأموریت معتبر نیست.')
    return record
  }, path)
  const mission = feed.data
  const run = async (action: Promise<unknown>) => {
    await action
    reload()
    await feed.refresh()
  }
  const proposal = mission?.proposal || mission?.plan?.proposal
  return (
    <>
      <Link to="/missions">بازگشت به مأموریت‌ها</Link>
      <Feedback feed={feed} />
      {mission && (
        <>
          <h1>{title(mission)}</h1>
          <div className="glass box">
            <div className="row">
              {status(mission.status)} · وضعیت اجرا: {status(mission.job?.state)} ·{' '}
              <Elapsed mission={mission} />
              <button
                onClick={() =>
                  speak(
                    `${title(mission)}، ${status(mission.status)}. ${proposal || 'پیشنهاد در دسترس نیست'}`,
                  )
                }
              >
                <Volume2 />
                خواندن وضعیت و پیشنهاد
              </button>
            </div>
            <p>پیشنهاد: {proposal || unavailable}</p>
            <div className="row">
              <button disabled>تأیید</button>
              <button disabled>درخواست بازنگری</button>
              <Action
                label="ارسال دوباره برای برنامه‌ریزی"
                perform={() => run(request(path + '/planning/redispatch', {}))}
              />
              <Action
                label="ادامهٔ پژوهش با زمان بیشتر"
                perform={() => run(request(path + '/research/continue', {}))}
              />
              <Action label="بایگانی" reason perform={(note) => run(archive([mission.id], note))} />
            </div>
            <small>رابط تأیید و بازنگری در دسترس نیست.</small>
          </div>
          <h2>مراحل طرح</h2>
          {entries(mission.plan?.steps || mission.steps)}
          <h2>گزارش فعالیت</h2>
          {entries(mission.events)}
        </>
      )}
    </>
  )
}
