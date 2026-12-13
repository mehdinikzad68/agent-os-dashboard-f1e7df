import type { Health } from '../api/types'

export const NODES = [
  { id: 'opencode', label: 'اوپن‌کد', curve: [243, 119, 410, 103, 395, 243, 552, 302] },
  { id: 'claude', label: 'کلاد', curve: [186, 315, 357, 304, 435, 324, 559, 339] },
  { id: 'memory', label: 'حافظهٔ مشترک', curve: [243, 594, 405, 610, 375, 413, 588, 404] },
  { id: 'codex', label: 'کدکس', curve: [1097, 119, 925, 105, 940, 222, 804, 290] },
  { id: 'cline', label: 'کلاین', curve: [1176, 359, 1032, 359, 928, 359, 789, 352] },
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

export function nodeState(node: SceneNode, health?: Health): NodeState {
  const tool = health?.tools?.find((entry) => matches(node, entry.name))
  const connection = health?.connections?.find((entry) => matches(node, entry.name)) ??
    health?.connections?.find((entry) => matches(node, entry.provider))
  const status = (tool?.status ?? connection?.status)?.trim().toLowerCase()
  switch (status) {
    case 'error': case 'failed': return 'error'
    case 'offline': case 'missing': case 'disconnected': return 'offline'
    case 'awaiting': case 'awaiting_approval': case 'pending': case 'queued': return 'awaiting'
    case 'running': case 'executing': case 'in_progress': return 'running'
    case 'idle': case 'inactive': return 'idle'
  }
  if (matches(node, health?.active_executor)) return 'running'
  switch (status) {
    case 'active': case 'ready': case 'available': case 'healthy': case 'ok': case 'online':
      return 'idle'
    default: return 'offline'
  }
}

export type Direction = 'input' | 'output'

export function activityNotMeasuredDirections(state: NodeState): readonly Direction[] {
  return NODE_STYLE[state].travel ? ['input', 'output'] : []
}

export const MAX_DOTS = 12
export function flowDots(states: readonly NodeState[]) {
  const dots = []
  for (const [index, node] of NODES.entries()) {
    const state = states[index] ?? 'offline'
    for (const direction of activityNotMeasuredDirections(state)) {
      if (dots.length === MAX_DOTS) return dots
      const seed = index * 0.38197 + (direction === 'input' ? 0.08 : 0.43)
      dots.push({
        curve: node.curve,
        direction,
        color: NODE_STYLE[state].color,
        duration: NODE_STYLE[state].travel * (1 + (seed % 0.16)),
        phase: seed % 1,
        radius: 3.1 + (seed * 3) % 1.3,
      })
    }
  }
  return dots
}

export function flowPosition(progress: number, direction: Direction) {
  const eased = progress - 0.055 * Math.sin(progress * Math.PI * 2)
  return direction === 'input' ? eased : 1 - eased
}
