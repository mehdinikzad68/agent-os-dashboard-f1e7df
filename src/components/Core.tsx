import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { AudioLines, BrainCircuit, Cpu, Database } from 'lucide-react'
const nodes = ['opencode', 'claude', 'حافظهٔ مشترک', 'codex', 'cline', 'هستهٔ پردازش']

export function Core({
  home = false,
  active,
  listening,
}: {
  home?: boolean
  active?: string
  listening?: boolean
}) {
  const host = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const root = host.current!
    const canvas = root.querySelector('canvas')!
    if (!canvas.getContext('webgl2')) return
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
    renderer.setSize(1080, 984, false)
    const scene = new THREE.Scene()
    const camera = new THREE.OrthographicCamera(-270, 270, 246, -246, 1, 1000)
    camera.position.z = 500
    const geometry = new THREE.BufferGeometry()
    const material = new THREE.PointsMaterial({
      size: 1.65,
      vertexColors: true,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const head = new THREE.Points(geometry, material)
    head.position.y = 68
    scene.add(head)
    const image = new Image()
    image.onload = () => {
      const source = document.createElement('canvas')
      source.width = 540
      source.height = 492
      const context = source.getContext('2d')!
      context.drawImage(image, 0, 0, 540, 492)
      const pixels = context.getImageData(0, 0, 540, 492).data
      const positions: number[] = [],
        colors: number[] = []
      for (let row = 60; row < 295; row += 1.5)
        for (let col = 180; col < 360; col += 1.5) {
          const horizontal = col - 270,
            vertical = 178 - row
          const depth =
            1 -
            (horizontal / (vertical < 0 ? 83 + vertical * 0.13 : 83)) ** 2 -
            (vertical / 118) ** 2
          if (depth < 0) continue
          const offset = 4 * (Math.floor(row) * 540 + Math.floor(col))
          const light = pixels[offset + 1] / 255
          if (light < 0.25) continue
          positions.push(
            horizontal,
            vertical,
            Math.sqrt(depth) * 84 +
              Math.exp(-((horizontal / 12) ** 2 + ((vertical + 40) / 24) ** 2)) * 19,
          )
          colors.push(light * 0.35, light, light * 1.3)
        }
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    }
    image.src = '/core.webp'
    let start: number | undefined,
      angle = 0,
      frame = 0
    canvas.onpointerdown = (event) => {
      start = event.clientX
      canvas.setPointerCapture(event.pointerId)
    }
    canvas.onpointermove = (event) => {
      if (start !== undefined)
        angle = Math.max(-1.25, Math.min(1.25, (event.clientX - start) / 170))
    }
    canvas.onlostpointercapture = () => {
      start = undefined
    }
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    function draw(time: number) {
      if (start === undefined) angle *= 0.95
      head.rotation.y = angle + (reduced ? 0 : Math.sin(time / 2800) * 0.055)
      root.style.setProperty('--turn', `${head.rotation.y * 24}deg`)
      material.opacity = 0.46 + Math.abs(angle) * 0.41
      if (geometry.attributes.position) renderer.render(scene, camera)
      frame = requestAnimationFrame(draw)
    }
    draw(0)
    return () => {
      cancelAnimationFrame(frame)
      image.onload = null
      geometry.dispose()
      material.dispose()
      renderer.dispose()
    }
  }, [])
  return (
    <div className={'core ' + (home ? 'homeCore' : '')} ref={host}>
      <div className="art">
        <img src="/core.webp" alt="هولوگرام آرتمیس" draggable={false} />
        <canvas />
      </div>
      <svg className="orbit" viewBox="0 0 540 492" fill="none" aria-hidden="true">
        <circle cx="270" cy="208" r="182" stroke="#36ceff" opacity=".28" strokeDasharray="1 5" />
        <circle
          cx="270"
          cy="208"
          r="166"
          stroke="#32cef9"
          opacity=".22"
          strokeDasharray="88 38 4 12"
        />
        {[45, 495].map((side) => (
          <g key={side} stroke="#59ccf9">
            {Array.from({ length: 31 }, (_, index) => (
              <path
                key={index}
                opacity={index % 5 ? 0.32 : 0.7}
                d={`M${side} ${122 + index * 6}h${(index % 5 ? 3 : 8) * (side === 45 ? 1 : -1)}`}
              />
            ))}
          </g>
        ))}
        {[83, 457].map((side) =>
          [64, 359].map((top) => (
            <path
              key={side + top}
              stroke="#47ddff"
              opacity=".68"
              d={`M${side - 4} ${top}h8m-4 -4v8`}
            />
          )),
        )}
        <ellipse
          cx="270"
          cy="440"
          rx="149"
          ry="32"
          stroke="#41deff"
          opacity=".45"
          strokeDasharray="50 8 2 6"
        />
        {home &&
          nodes.map((name, index) => {
            const bright = name === active?.toLowerCase(),
              height = 112 + (index % 3) * 113
            return (
              <g key={name} transform={index < 3 ? '' : 'translate(540 0) scale(-1 1)'}>
                {[-2, -1, 0, 1, 2].map((line) => (
                  <path
                    key={line}
                    d={`M40 ${height} C125 ${height + line * 13} 108 ${220 + line * 20} 195 ${210 + line * 7}`}
                    stroke={bright ? (line % 2 ? '#55ffc7' : '#ffb144') : '#7cdcfe'}
                    strokeWidth={bright ? 1.6 : 1}
                    strokeDasharray={bright ? 'none' : '3 6'}
                    opacity={bright ? 1 : 0.7}
                  >
                    <animate
                      attributeName="stroke-dashoffset"
                      from="0"
                      to="36"
                      dur="3s"
                      repeatCount="indefinite"
                    />
                  </path>
                ))}
              </g>
            )
          })}
      </svg>
      {home &&
        nodes.map((name, index) => {
          const Icon = index === 2 ? Database : index === 5 ? BrainCircuit : Cpu
          return (
            <span
              key={name}
              className={'node ' + (active?.toLowerCase() === name ? 'active' : '')}
              style={{ [index < 3 ? 'left' : 'right']: '-6%', top: `${19 + (index % 3) * 23}%` }}
            >
              <Icon size={18} />
              {name}
            </span>
          )
        })}
      <div className="coreLabel">
        <AudioLines size={21} />
        {listening ? 'در حال شنیدن…' : 'هستهٔ آرتمیس'}
      </div>
    </div>
  )
}
