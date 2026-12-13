import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, NavLink, Route, Routes, Navigate } from 'react-router-dom'
import { Bell, CalendarDays, Clock3, LogOut, Trash2, X } from 'lucide-react'
import '@fontsource-variable/vazirmatn'
import './style.css'
import { save, token } from './api/client'
import { title, useMissions } from './hooks/useMissions'
import { Login } from './components/Login'
import { Home, Knowledge, Models, Tools, useHealth } from './components/Overview'
import { Detail, Missions, status } from './components/Missions'
import { Assistant } from './components/Assistant'

function Clock() {
  const [now, tick] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => tick(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])
  return (
    <div className="clock">
      <CalendarDays />
      {now.toLocaleDateString('fa-IR', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })}
      <em /> <Clock3 />
      <bdi dir="ltr">{now.toLocaleTimeString('fa-IR', { hour12: false })}</bdi>
    </div>
  )
}
function Brand() {
  return (
    <div className="brand" dir="ltr">
      <svg
        width="42"
        height="46"
        viewBox="0 0 44 48"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinejoin="round"
      >
        <path d="M22 3 41 14v20L22 45 3 34V14Z" />
        <path d="M10 30 22 11l12 19-12 7Z M10 30l12-7 12 7M22 23V11" />
      </svg>
      <span>
        Agent <b>OS</b>
      </span>
    </div>
  )
}
const navigation = {
  '/': 'خانه',
  '/missions': 'مأموریت‌ها',
  '/models': 'مدل‌ها',
  '/tools': 'ابزارها',
  '/knowledge': 'دانش',
}
function Dashboard({ logout }: { logout: () => void }) {
  const feed = useMissions(),
    health = useHealth()
  const [listening, indicate] = useState(false),
    [open, toggle] = useState(false)
  const [notes, update] = useState<{ id: number; text: string; read: boolean }[]>([])
  const previous = useRef(feed.data),
    sequence = useRef(0)
  function notify(text: string) {
    const note = { id: ++sequence.current, text, read: false }
    update((last) => [note, ...last])
  }
  useEffect(() => {
    if (previous.current && feed.data)
      for (const mission of feed.data) {
        if (previous.current.find((item) => item.id === mission.id)?.status !== mission.status)
          notify(`${title(mission)} · ${status(mission.status)}`)
      }
    previous.current = feed.data
  }, [feed.data])
  useEffect(() => {
    if (feed.error) notify(feed.error)
  }, [feed.error])
  useEffect(() => {
    if (health.error) notify(health.error)
  }, [health.error])
  return (
    <>
      <header>
        <div className="row">
          <button title="خروج" onClick={logout}>
            <LogOut />
          </button>
          <button title="اعلان‌ها" onClick={() => toggle(!open)}>
            <Bell />
            {notes.filter((note) => !note.read).length.toLocaleString('fa')}
          </button>
        </div>
        <nav>
          {Object.entries(navigation).map(([path, label]) => (
            <NavLink key={path} to={path}>
              {label}
            </NavLink>
          ))}
        </nav>
        <Brand />
      </header>
      {open && (
        <aside className="panel glass notes">
          <div className="row">
            اعلان‌های این نشست
            <button onClick={() => toggle(false)}>
              <X />
            </button>
          </div>
          {!notes.length && <p>اعلانی وجود ندارد.</p>}
          {notes.map((note) => (
            <div className="mission" key={note.id}>
              <button
                className={note.read ? 'muted' : ''}
                onClick={() =>
                  update(
                    notes.map((item) => (item.id === note.id ? { ...item, read: true } : item)),
                  )
                }
              >
                {note.text}
                {!note.read && ' · خوانده‌نشده'}
              </button>
              <button
                title="حذف اعلان"
                onClick={() =>
                  confirm('این اعلان حذف شود؟') &&
                  update(notes.filter((item) => item.id !== note.id))
                }
              >
                <Trash2 />
              </button>
            </div>
          ))}
          <div className="row">
            <button
              disabled={!notes.length}
              onClick={() => confirm('همهٔ اعلان‌ها حذف شوند؟') && update([])}
            >
              حذف همه
            </button>
            <button
              disabled={!notes.some((note) => note.read)}
              onClick={() =>
                confirm('اعلان‌های خوانده‌شده حذف شوند؟') &&
                update(notes.filter((note) => !note.read))
              }
            >
              حذف خوانده‌شده‌ها
            </button>
          </div>
        </aside>
      )}
      <main className="dashboard">
        <Routes>
          <Route path="/" element={<Home health={health} feed={feed} listening={listening} />} />
          <Route path="/missions" element={<Missions feed={feed} />} />
          <Route path="/missions/:id" element={<Detail reload={feed.refresh} />} />
          <Route path="/models" element={<Models health={health} />} />
          <Route path="/tools" element={<Tools health={health} />} />
          <Route path="/knowledge" element={<Knowledge />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Assistant listening={listening} indicate={indicate} />
    </>
  )
}
function App() {
  const [state, set] = useState(token() ? 'in' : 'out')
  useEffect(() => {
    const expire = () => set('expired')
    window.addEventListener('expired', expire)
    return () => window.removeEventListener('expired', expire)
  }, [])
  return state === 'in' ? (
    <Dashboard
      logout={() => {
        save()
        set('out')
      }}
    />
  ) : (
    <>
      <header>
        <Clock />
        <Brand />
      </header>
      <Login expired={state === 'expired'} enter={() => set('in')} />
    </>
  )
}
createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
)
