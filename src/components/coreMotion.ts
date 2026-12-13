import * as THREE from 'three'
import { curveAxis, flowDots, flowOpacity, flowPosition, HEIGHT, WIDTH, type Activity } from './coreActivity'

function lightSprite(color: string) {
  const sprite = document.createElement('canvas')
  sprite.width = sprite.height = 64
  const context = sprite.getContext('2d')!
  const glow = context.createRadialGradient(32, 32, 0, 32, 32, 32)
  glow.addColorStop(0, '#ffffff')
  glow.addColorStop(0.15, '#edfcff')
  glow.addColorStop(0.24, color)
  glow.addColorStop(0.4, color + '75')
  glow.addColorStop(1, color + '00')
  context.fillStyle = glow
  context.fillRect(0, 0, 64, 64)
  return sprite
}

export function flowPainter(canvas: HTMLCanvasElement, activity: readonly Activity[]) {
  const schedule = flowDots(activity)
  if (!schedule.length) return
  const context = canvas.getContext('2d')
  if (!context) return
  const sprites = new Map<string, HTMLCanvasElement>()
  const dots = schedule.map((dot) => {
    const sprite = sprites.get(dot.color) ?? lightSprite(dot.color)
    sprites.set(dot.color, sprite)
    return { ...dot, sprite }
  })
  context.globalCompositeOperation = 'lighter'
  return (time: number) => {
    context.clearRect(0, 0, WIDTH, HEIGHT)
    for (let index = 0; index < dots.length; index++) {
      const dot = dots[index]
      const curve = dot.curve
      const progress = (time / dot.duration + dot.phase) % 1
      const fade = flowOpacity(progress)
      for (let tail = 14; tail >= 0; tail--) {
        const age = progress - tail * 0.004
        if (age < 0) continue
        const ratio = flowPosition(age, dot.direction)
        const left = curveAxis(curve, ratio, 0)
        const top = curveAxis(curve, ratio, 1)
        const scale = 1 - tail / 15
        const radius = dot.radius * (tail ? 1.7 * scale + 0.6 : 4.3)
        context.globalAlpha = fade * (tail ? 0.46 * scale : 1)
        context.drawImage(dot.sprite, left - radius, top - radius, radius * 2, radius * 2)
      }
    }
  }
}

export function animateFlows(canvas: HTMLCanvasElement, activity: readonly Activity[]) {
  const paint = flowPainter(canvas, activity)
  if (!paint) return
  const draw = (time: number) => {
    paint(time)
    frame = requestAnimationFrame(draw)
  }
  let frame = requestAnimationFrame(draw)
  return () => {
    cancelAnimationFrame(frame)
    canvas.getContext('2d')?.clearRect(0, 0, WIDTH, HEIGHT)
  }
}

function sampleImage(image: HTMLImageElement) {
  const source = document.createElement('canvas')
  source.width = WIDTH
  source.height = HEIGHT
  const context = source.getContext('2d')
  if (!context) return
  context.drawImage(image, 0, 0, WIDTH, HEIGHT)
  const pixels = context.getImageData(0, 0, WIDTH, HEIGHT).data
  const positions: number[] = [], colors: number[] = []
  for (let row = 0; row < HEIGHT; row += 2) {
    for (let col = 0; col < WIDTH; col += 2) {
      const offset = 4 * (row * WIDTH + col)
      const red = pixels[offset] / 255
      const green = pixels[offset + 1] / 255
      const blue = pixels[offset + 2] / 255
      const light = 0.2126 * red + 0.7152 * green + 0.0722 * blue
      if (light < 0.22) continue
      positions.push(col + 0.5, HEIGHT - row - 0.5, light * light * 7)
      colors.push(red, green, blue)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  return geometry
}

export function startRelief(canvas: HTMLCanvasElement, image: HTMLImageElement) {
  let renderer: THREE.WebGLRenderer
  try {
    const context = canvas.getContext('webgl2', { alpha: true })
    if (!context) return
    renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true })
  } catch {
    return
  }
  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(0, WIDTH, HEIGHT, 0, 1, 100)
  camera.position.z = 50
  const uniforms = { clock: { value: 0 }, tilt: { value: new THREE.Vector2() } }
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexColors: true,
    transparent: true,
    premultipliedAlpha: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    vertexShader: `
      uniform float clock;
      uniform vec2 tilt;
      varying vec4 light;
      void main() {
        vec3 point = position;
        point.xy += position.z * tilt;
        float amber = step(color.b + 0.17, color.r) * step(0.72, color.r);
        float phase = dot(floor(position.xy / 5.0), vec2(12.9898, 78.233));
        float spark = amber * pow(max(0.0, sin(phase + clock * 2.1)), 14.0);
        float breath = 0.084 + 0.038 * sin(clock * 1.35);
        light = vec4(color, breath + spark * 0.44);
        gl_PointSize = 2.6 + spark * 6.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(point, 1.0);
      }`,
    fragmentShader: `
      varying vec4 light;
      void main() {
        float falloff = 1.0 - smoothstep(0.0, 0.5, length(gl_PointCoord - 0.5));
        gl_FragColor = vec4(light.rgb, 1.0) * light.a * falloff;
      }`,
  })
  let geometry: THREE.BufferGeometry | undefined
  let start: number | undefined, angle = 0, frame = 0
  let targetX = 0, targetY = 0, tiltX = 0, tiltY = 0
  function draw(time: number) {
    const seconds = time / 1000
    if (start === undefined) angle *= 0.95
    tiltX += (targetX - tiltX) * 0.07
    tiltY += (targetY - tiltY) * 0.07
    uniforms.clock.value = seconds
    uniforms.tilt.value.set(
      Math.sin(angle + Math.sin(seconds / 2.8) * 0.075 + tiltX),
      Math.sin(tiltY + Math.cos(seconds / 3.6) * 0.04),
    )
    renderer.render(scene, camera)
    frame = requestAnimationFrame(draw)
  }
  function pause() {
    cancelAnimationFrame(frame)
    delete canvas.dataset.ready
  }
  function resume() {
    if (!geometry || renderer.getContext().isContextLost()) return
    canvas.dataset.ready = 'true'
    frame = requestAnimationFrame(draw)
  }
  function load() {
    try {
      geometry = sampleImage(image)
    } catch {
      return
    }
    if (!geometry) return
    scene.add(new THREE.Points(geometry, material))
    resume()
  }
  canvas.addEventListener('webglcontextlost', pause)
  canvas.addEventListener('webglcontextrestored', resume)
  if (image.complete && image.naturalWidth) load()
  else image.addEventListener('load', load, { once: true })
  canvas.onpointerdown = (event) => {
    start = event.clientX
    canvas.setPointerCapture(event.pointerId)
  }
  canvas.onpointermove = (event) => {
    if (start !== undefined) {
      angle = Math.max(-1.25, Math.min(1.25, (event.clientX - start) / 170))
    } else {
      targetX = (event.offsetX / canvas.clientWidth - 0.5) * 0.38
      targetY = (0.5 - event.offsetY / canvas.clientHeight) * 0.32
    }
  }
  canvas.onpointerleave = () => { targetX = targetY = 0 }
  canvas.onlostpointercapture = () => { start = undefined }
  return () => {
    pause()
    canvas.removeEventListener('webglcontextlost', pause)
    canvas.removeEventListener('webglcontextrestored', resume)
    image.removeEventListener('load', load)
    canvas.onpointerdown = canvas.onpointermove = canvas.onpointerleave = canvas.onlostpointercapture = null
    geometry?.dispose()
    material.dispose()
    renderer.dispose()
  }
}
