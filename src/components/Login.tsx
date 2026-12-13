import { useState } from 'react'
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Fingerprint,
  KeyRound,
  LoaderCircle,
  RefreshCw,
  Server,
  ShieldCheck,
} from 'lucide-react'
import { base, missions, request, save } from '../api/client'
import { useLiveRefresh } from '../hooks/useLiveRefresh'
import { Core } from './Core'

export function Login({ enter, expired }: { enter: () => void; expired: boolean }) {
  const health = useLiveRefresh(() => request<boolean>('status', undefined, null, true))
  const [visible, show] = useState(false),
    [busy, wait] = useState(false),
    [error, report] = useState(expired ? 'اعتبار نشست پایان یافته است. دوباره وارد شوید.' : '')
  return (
    <>
      <main className="auth">
        <form
          className="login glass"
          onSubmit={async (event) => {
            event.preventDefault()
            const form = new FormData(event.currentTarget)
            const value = String(form.get('credential')).trim()
            if (!value) return report('توکن دسترسی را وارد کنید.')
            wait(true)
            report('')
            try {
              await missions(value)
              save(value, form.has('remember'))
              enter()
            } catch (reason) {
              report((reason as Error).message)
            } finally {
              wait(false)
            }
          }}
        >
          <div className="print">
            <Fingerprint size={40} strokeWidth={1.5} />
          </div>
          <h1>ورود به مرکز فرماندهی</h1>
          <p>برای دسترسی به سامانه، توکن خود را وارد کنید.</p>
          <label htmlFor="credential">توکن دسترسی</label>
          <div className="field">
            <KeyRound size={19} />
            <input
              name="credential"
              id="credential"
              autoComplete="off"
              type={visible ? 'text' : 'password'}
              placeholder="توکن دسترسی را وارد کنید"
              required
            />
            <button
              type="button"
              aria-label={visible ? 'پنهان کردن توکن' : 'نمایش توکن'}
              onClick={() => show(!visible)}
            >
              {visible ? <EyeOff /> : <Eye />}
            </button>
          </div>
          <label className="remember">
            <input type="checkbox" name="remember" />
            مرا به خاطر بسپار
          </label>
          {error && (
            <div className="error" role="alert">
              {error}
            </div>
          )}
          <button className="primary" disabled={busy}>
            {busy ? (
              <>
                <LoaderCircle className="spin" />
                در حال بررسی…
              </>
            ) : (
              <>
                ورود به سامانه <ArrowLeft />
              </>
            )}
          </button>
          <div className="server">
            <Server size={17} />
            <bdi>{base.replace(/^https?:\/\//, '')}</bdi>
            <span className={health.loading ? '' : health.error ? 'warn' : 'ok'}>
              <i />
              {health.loading ? 'در حال بررسی' : health.error ? 'قطع ارتباط' : 'متصل'}
            </span>
            <button
              type="button"
              disabled={health.loading}
              title="بررسی دوبارهٔ اتصال"
              onClick={health.refresh}
            >
              <RefreshCw size={15} className={health.loading ? 'spin' : ''} />
            </button>
          </div>
        </form>
        <Core />
      </main>
      <footer>
        <span>
          <ShieldCheck size={17} />
          محیط محلی و خصوصی
        </span>
        <small dir="ltr">
          AGENT OS <em>/</em> V1.0.0
        </small>
      </footer>
    </>
  )
}
