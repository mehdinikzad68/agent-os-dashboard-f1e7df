import type { FlowDirection, Health } from '../api/types'

export const WIDTH = 1360
export const HEIGHT = 765

export const NODES = [
  { id: 'opencode', label: 'اوپن‌کد', curve: [243, 119, 410, 103, 395, 243, 552, 302] },
  { id: 'claude', label: 'کلاد', curve: [186, 315, 357, 304, 435, 324, 559, 339] },
  { id: 'memory', label: 'حافظهٔ مشترک', curve: [243, 594, 405, 610, 375, 413, 588, 404] },
  { id: 'codex', label: 'کدکس', curve: [1097, 119, 925, 105, 940, 222, 804, 290] },
  { id: 'cline', label: 'کلاین', curve: [1175.5, 359.5, 1032, 359, 928, 359, 789, 352] },
  { id: 'brain', label: 'هستهٔ پردازش', curve: [1098, 594, 910, 606, 958, 428, 766, 407] },
] as const

export type SceneNode = (typeof NODES)[number]
export type NodeState = 'running' | 'awaiting' | 'idle' | 'error' | 'offline'

export const NODE_STYLE = {
  running: { text: 'در حال اجرا', color: '#22d3ee', pulse: 1.9, opacity: 1, glow: 16, travel: 2700 },
  awaiting: { text: 'در انتظار', color: '#ffb64a', pulse: 3.8, opacity: 1, glow: 13, travel: 6800 },
  idle: { text: 'بی‌کار', color: '#96d9ed', pulse: 0, opacity: 0.4, glow: 0, travel: 0 },
  error: { text: 'خطا', color: '#ff5869', pulse: 0, opacity: 1, glow: 13, travel: 0 },
  offline: { text: 'خارج از دسترس', color: '#8494a6', pulse: 0, opacity: 1, glow: 0, travel: 0 },
} as const

function matches(node: SceneNode, name?: string) {
  const key = name?.trim().toLowerCase().replace(/[ -]/g, '_')
  return key === node.id || key === node.label.replaceAll(' ', '_') ||
    (node.id === 'memory' && key === 'shared_memory') ||
    (node.id === 'brain' && key === 'processing_core')
}

function resolveState(status: string | undefined, active: boolean): NodeState {
  switch (status) {
    case 'error': case 'failed': return 'error'
    case 'offline': case 'missing': case 'disconnected': return 'offline'
    case 'awaiting': case 'awaiting_approval': case 'pending': case 'queued': return 'awaiting'
    case 'running': case 'executing': case 'in_progress': return 'running'
    case 'idle': case 'inactive': return 'idle'
  }
  if (active) return 'running'
  switch (status) {
    case 'active': case 'ready': case 'available': case 'healthy': case 'ok': case 'online':
      return 'idle'
    default: return 'offline'
  }
}

export interface Activity {
  state: NodeState
  direction?: FlowDirection
}

export function nodeActivity(node: SceneNode, health?: Health): Activity {
  const tool = health?.tools?.find((entry) => matches(node, entry.name))
  const connection = health?.connections?.find((entry) => matches(node, entry.name)) ??
    health?.connections?.find((entry) => matches(node, entry.provider))
  const status = (tool?.status ?? connection?.status)?.trim().toLowerCase().replace(/[ -]/g, '_')
  const active = matches(node, health?.active_executor)
  const state = resolveState(status, active)
  const direction = tool?.direction ?? connection?.direction ?? (active ? health?.direction : undefined)
  if (NODE_STYLE[state].travel && (direction === 'input' || direction === 'output')) {
    return { state, direction }
  }
  return { state }
}

const UNMEASURED_PAIR: readonly FlowDirection[] = ['input', 'output']
export const MAX_DOTS = 12
export function flowDots(activity: readonly Activity[]) {
  const dots = []
  for (const [index, node] of NODES.entries()) {
    const { state, direction } = activity[index] ?? { state: 'offline' }
    const style = NODE_STYLE[state]
    if (!style.travel) continue
    for (let slot = 0; slot < UNMEASURED_PAIR.length; slot++) {
      if (dots.length === MAX_DOTS) return dots
      const seed = index * 0.38197 + slot * (0.42 + 0.06 * Math.sin(index)) + 0.08
      dots.push({
        curve: node.curve,
        direction: direction ?? UNMEASURED_PAIR[slot],
        color: style.color,
        duration: style.travel * (1 + (index * 0.037) % 0.16),
        phase: seed % 1,
        radius: 3.1 + (seed * 3) % 1.3,
      })
    }
  }
  return dots
}

export function flowPosition(progress: number, direction: FlowDirection) {
  const eased = progress - 0.055 * Math.sin(progress * Math.PI * 2)
  return direction === 'input' ? eased : 1 - eased
}

export function curveAxis(curve: SceneNode['curve'], ratio: number, axis: 0 | 1) {
  const rest = 1 - ratio
  return rest ** 3 * curve[axis] + 3 * rest * rest * ratio * curve[axis + 2] +
    3 * rest * ratio * ratio * curve[axis + 4] + ratio ** 3 * curve[axis + 6]
}

export function flowOpacity(progress: number) {
  return Math.max(0, Math.min(1, progress * 8, (1 - progress) * 8))
}
