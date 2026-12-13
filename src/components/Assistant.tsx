import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Bot, Mic, Send, Square, X } from 'lucide-react'
import type { Answer } from '../api/types'
import { request, unavailable } from '../api/client'
import { speak } from './Missions'

const handsFree = import.meta.env.VITE_AGENT_OS_HANDS_FREE === 'true'
export function Assistant({
  listening,
  indicate,
}: {
  listening: boolean
  indicate: (value: boolean) => void
}) {
  const { pathname } = useLocation()
  const [open, toggle] = useState(false),
    [text, write] = useState(''),
    [busy, set] = useState(false),
    [error, report] = useState('')
  const [history, add] = useState<{ question: string; answer: string; model: string }[]>([])
  const [review, preview] = useState('')
  const mic = useRef<SpeechRecognition>(),
    timer = useRef<number>(),
    log = useRef<HTMLDivElement>(null)
  function stop() {
    clearTimeout(timer.current)
    const current = mic.current
    mic.current = undefined
    current?.abort()
    indicate(false)
    window.speechSynthesis?.cancel()
  }
  useEffect(() => () => stop(), [pathname])
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight
  }, [history, open])
  function start(mode: 'chat' | 'mission' | 'continuous') {
    stop()
    report('')
    preview('')
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!Recognition) return report('تشخیص گفتار در این مرورگر در دسترس نیست.')
    const recognition = new Recognition()
    mic.current = recognition
    recognition.lang = 'fa-IR'
    recognition.continuous = mode === 'continuous'
    recognition.interimResults = true
    let buffer = '',
      awake = mode !== 'continuous',
      failed = false
    function finish() {
      if (!buffer || mic.current !== recognition) return
      const phrase = buffer.trim()
      buffer = ''
      awake = mode !== 'continuous'
      if (mode === 'mission' || /^(مأموریت|ماموریت|تأیید|تایید|بازنگری|اصلاح)/.test(phrase)) {
        stop()
        preview(phrase)
        speak('درخواست شما: ' + phrase + '؛ برای بررسی، تأیید دستی لازم است.')
      } else write(phrase)
    }
    recognition.onresult = (event) => {
      if (mic.current !== recognition) return
      clearTimeout(timer.current)
      for (let index = event.resultIndex; index < event.results.length; index++) {
        const result = event.results[index]
        if (!result.isFinal) continue
        let phrase = result[0].transcript.trim()
        if (!awake) {
          if (!phrase.includes('آرتمیس')) continue
          awake = true
          phrase = phrase.split('آرتمیس').pop() || ''
        }
        buffer = (buffer + ' ' + phrase).trim()
      }
      timer.current = window.setTimeout(finish, 1400)
    }
    recognition.onerror = () => {
      if (mic.current === recognition) {
        failed = true
        report('دریافت صدا ممکن نشد. دسترسی میکروفن را بررسی کنید.')
      }
    }
    recognition.onend = () => {
      if (mic.current !== recognition) return
      finish()
      if (mic.current !== recognition) return
      if (!failed && mode === 'continuous') {
        recognition.start()
        return
      }
      mic.current = undefined
      indicate(false)
    }
    recognition.start()
    indicate(true)
  }
  return (
    <>
      {!open ? (
        <button className="fab" onClick={() => toggle(true)}>
          <Bot />
          آرتمیس
        </button>
      ) : (
        <aside className="glass panel">
          <div className="row">
            <Bot />
            دستیار آرتمیس
            <button
              onClick={() => {
                stop()
                toggle(false)
              }}
              aria-label="بستن"
            >
              <X />
            </button>
          </div>
          <small>فقط برای توضیح · بدون اختیار اجرای عملیات</small>
          <div className="log" ref={log}>
            {history.map((item, index) => (
              <div key={index}>
                <p>{item.question}</p>
                {item.answer}
                <small>مدل پاسخ‌دهنده: {item.model}</small>
              </div>
            ))}
          </div>
          {error && <p className="error">{error}</p>}
          {review && (
            <div>
              <p>بازخوانی درخواست: {review}</p>
              <p>ثبت مأموریت، تأیید و بازنگری از طریق رابط فعلی ممکن نیست.</p>
              <button
                onClick={async () => {
                  if (
                    !confirm(
                      `متن زیر را برای کپی کردن تأیید می‌کنید؟ هیچ عملیاتی اجرا نمی‌شود.\n${review}`,
                    )
                  )
                    return
                  try {
                    await navigator.clipboard.writeText(review)
                    preview('')
                    report('متن کپی شد. هیچ درخواستی ثبت نشد.')
                  } catch {
                    report('کپی کردن متن در دسترس نیست.')
                  }
                }}
              >
                تأیید متن و کپی
              </button>
              <button onClick={() => preview('')}>بستن پیش‌نویس</button>
            </div>
          )}
          <form
            className="row"
            onSubmit={async (event) => {
              event.preventDefault()
              if (!text.trim() || busy) return
              const question = text.trim()
              set(true)
              report('')
              stop()
              try {
                const result = await request<Answer>('artemis/chat', {
                  message: `فقط توضیح بده و هیچ عملیاتی انجام نده. صفحهٔ فعلی: ${pathname}\n${question}`,
                })
                const answer = result?.reply || result?.answer || result?.message
                if (typeof answer !== 'string' || !answer)
                  throw new Error('پاسخ دستیار در دسترس نیست.')
                add((previous) => [
                  ...previous,
                  { question, answer, model: result.model || unavailable },
                ])
                write('')
              } catch (reason) {
                report((reason as Error).message)
              } finally {
                set(false)
              }
            }}
          >
            <input
              placeholder="پرسش خود را بنویسید"
              value={text}
              onChange={(event) => write(event.target.value)}
              disabled={busy}
            />
            <button disabled={busy} aria-label="ارسال">
              {busy ? 'در حال پاسخ…' : <Send />}
            </button>
          </form>
          <div className="row">
            {listening ? (
              <button className="warn" onClick={stop}>
                <Square />
                قطع فوری شنیدن
              </button>
            ) : (
              <>
                <button onClick={() => start('chat')}>
                  <Mic />
                  گفتار
                </button>
                <button onClick={() => start('mission')}>مأموریت صوتی</button>
                {handsFree && (
                  <button onClick={() => start('continuous')}>شنیدن با «آرتمیس»</button>
                )}
              </>
            )}
          </div>
          <small>مرورگر ممکن است برای تبدیل گفتار، صدا را به سرویس بیرونی بفرستد.</small>
        </aside>
      )}
    </>
  )
}
