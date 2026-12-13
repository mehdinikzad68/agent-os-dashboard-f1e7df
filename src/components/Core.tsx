import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { AudioLines, BrainCircuit, Cpu, Database, GitBranch, CodeXml, Terminal } from 'lucide-react'
import type { Health } from '../api/types'
import { NODE_STYLE, NODES, nodeState, type NodeState } from './coreActivity'
import { animateFlows, HEIGHT, startRelief, WIDTH } from './coreMotion'

const icons = { opencode: GitBranch, claude: Cpu, memory: Database, codex: CodeXml, cline: Terminal, brain: BrainCircuit }
const motionPreference = '(prefers-reduced-motion: reduce)'

function Connections({ states, reduced }: { states: NodeState[]; reduced: boolean }) {
  const flow = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (!reduced) return animateFlows(flow.current!, states)
  }, [states, reduced])

  return (
    <>
      <svg className="links" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} fill="none" aria-hidden="true">
        {NODES.map(({ id, curve }, index) => {
          const style = NODE_STYLE[states[index]]
          const lit = style.glow > 0
          const path = `M${curve[0]} ${curve[1]} C${curve.slice(2).join(' ')}`
          return (
            <g key={id} stroke={style.color} opacity={lit ? 0.93 : 0.42}>
              {lit && <path d={path} strokeWidth="7" opacity=".15" />}
              <path d={path} strokeWidth={lit ? 1.8 : 1.2} />
            </g>
          )
        })}
      </svg>
      {!reduced && <canvas className="flow" ref={flow} width={WIDTH} height={HEIGHT} aria-hidden="true" />}
      {NODES.map(({ id, label, curve }, index) => {
        const state = states[index]
        const style = NODE_STYLE[state]
        const Icon = icons[id]
        return (
          <span
            key={id}
            className={`node ${curve[0] < WIDTH / 2 ? 'left' : 'right'}`}
            data-state={state}
            data-node={id}
            role="img"
            tabIndex={0}
            aria-label={`${label}، ${style.text}`}
            dir="rtl"
            style={{
              left: `${curve[0] / WIDTH * 100}%`,
              top: `${curve[1] / HEIGHT * 100}%`,
              color: style.color,
              '--strength': style.opacity,
              '--glow': `${style.glow}px`,
              '--pulse': `${style.pulse}s`,
            } as CSSProperties}
          >
            <span className="ring">{state !== 'offline' && <Icon aria-hidden="true" />}</span>
            <span className="nodeName">{label}<span>{style.text}</span></span>
          </span>
        )
      })}
    </>
  )
}

export function Core({ home = false, health, listening }: {
  home?: boolean
  health?: Health
  listening?: boolean
}) {
  const image = useRef<HTMLImageElement>(null)
  const relief = useRef<HTMLCanvasElement>(null)
  const [reduced, setReduced] = useState(() => matchMedia(motionPreference).matches)
  const states = useMemo(() => NODES.map((node) => nodeState(node, health)), [health])
  useEffect(() => {
    const media = matchMedia(motionPreference)
    const update = () => setReduced(media.matches)
    media.addEventListener('change', update)
    update()
    return () => media.removeEventListener('change', update)
  }, [])
  useEffect(() => {
    if (!reduced) return startRelief(relief.current!, image.current!)
  }, [reduced])

  return (
    <div className={home ? 'core homeCore' : 'core'}>
      <div className="art">
        <img ref={image} src="/assets/hologram-reference.jpg" alt="هولوگرام آرتمیس" draggable={false} />
        {!reduced && <canvas ref={relief} width={WIDTH} height={HEIGHT} aria-hidden="true" />}
      </div>
      {home && <Connections states={states} reduced={reduced} />}
      <div className="coreLabel">
        <AudioLines size={21} />
        {listening ? 'در حال شنیدن…' : 'هستهٔ آرتمیس'}
      </div>
    </div>
  )
}
