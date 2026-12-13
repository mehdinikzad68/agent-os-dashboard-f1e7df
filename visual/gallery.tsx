import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/vazirmatn'
import '../src/style.css'
import './gallery.css'
import type { Health } from '../src/api/types'
import { Core, Connections } from '../src/components/Core'
import { HEIGHT, NODES, WIDTH, nodeActivity } from '../src/components/coreActivity'
import { flowPainter } from '../src/components/coreMotion'

const sample: Health = {
  tools: [
    { name: 'opencode', status: 'running', direction: 'input' },
    { name: 'claude', status: 'queued', direction: 'output' },
    { name: 'shared_memory', status: 'idle' },
    { name: 'codex', status: 'running', direction: 'output' },
    { name: 'cline', status: 'offline' },
    { name: 'processing_core', status: 'failed' },
  ],
}
const activity = NODES.map((node) => nodeActivity(node, sample))

function Frame({ time }: { time: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (canvas.current) flowPainter(canvas.current, activity)?.(time)
  }, [time])
  return (
    <section>
      <h3>{time.toLocaleString('fa')} میلی‌ثانیه</h3>
      <div className="core still">
        <Connections activity={activity} reduced />
        <canvas className="flow" width={WIDTH} height={HEIGHT} ref={canvas} />
      </div>
    </section>
  )
}

function Gallery() {
  const scene = useRef<HTMLElement>(null)
  const [relief, setRelief] = useState(false)
  useEffect(() => {
    const container = scene.current!
    const detect = () => setRelief(Boolean(container.querySelector('.art canvas[data-ready]')))
    const observer = new MutationObserver(detect)
    observer.observe(container, { attributes: true, childList: true, subtree: true })
    detect()
    return () => observer.disconnect()
  }, [])
  return (
    <>
      <div className="comparison">
        <section>
          <h2>تصویر مرجع</h2>
          <img src="/assets/hologram-reference.jpg" alt="تصویر کامل مرجع" />
        </section>
        <section ref={scene}>
          <h2>نمای خانه با دادهٔ آزمایشی · {relief ? 'برجستگی سه‌بعدی' : 'تصویر ثابت'}</h2>
          <Core home health={sample} />
        </section>
      </div>
      <div className="matrix">
        <Connections activity={activity} reduced />
      </div>
      <h2>ورودی اوپن‌کد از چپ به هسته · خروجی کدکس از هسته به راست</h2>
      <div className="frames" dir="ltr">
        {[100, 480, 860].map((time) => <Frame key={time} time={time} />)}
      </div>
    </>
  )
}

createRoot(document.getElementById('gallery')!).render(<Gallery />)
