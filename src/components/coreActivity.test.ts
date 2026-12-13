import { describe, expect, it } from 'vitest'
import {
  curveAxis, flowDots, flowOpacity, flowPosition, MAX_DOTS, nodeActivity, NODE_STYLE, NODES,
  type Activity, type NodeState,
} from './coreActivity'

describe('home telemetry', () => {
  it.each([
    ['running', 'running'], ['in progress', 'running'], ['queued', 'awaiting'],
    ['awaiting_approval', 'awaiting'], ['pending', 'awaiting'], ['idle', 'idle'],
    ['healthy', 'idle'], ['failed', 'error'], ['error', 'error'], ['missing', 'offline'],
    ['disconnected', 'offline'], ['unexpected', 'offline'],
  ])('maps %s to %s', (status, expected) => {
    expect(nodeActivity(NODES[0], { tools: [{ name: 'OpenCode', status }] }).state).toBe(expected)
  })

  it('does not infer activity from a configured seat or an unrelated executor', () => {
    for (const node of NODES) {
      expect(nodeActivity(node)).toEqual({ state: 'offline' })
      expect(nodeActivity(node, { seats: { brain: node.label }, active_executor: 'unknown' }))
        .toEqual({ state: 'offline' })
    }
  })

  it('uses active executor direction only for the matching node and respects failures', () => {
    const health = { active_executor: ' CODEX ', direction: 'output' } as const
    expect(nodeActivity(NODES[3], health)).toEqual({ state: 'running', direction: 'output' })
    expect(nodeActivity(NODES[4], health)).toEqual({ state: 'offline' })
    expect(nodeActivity(NODES[3], {
      ...health, tools: [{ name: 'codex', status: 'failed' }],
    })).toEqual({ state: 'error' })
  })

  it('matches the provider, shared memory and Persian processing core names', () => {
    const connections = [
      { provider: 'claude', name: 'local', status: 'offline' },
      { provider: 'local', name: 'shared-memory', status: 'queued', direction: 'input' as const },
      { provider: 'local', name: 'هستهٔ پردازش', status: 'running' },
    ]
    expect(nodeActivity(NODES[1], { connections, active_executor: 'claude' }).state).toBe('offline')
    expect(nodeActivity(NODES[2], { connections })).toEqual({ state: 'awaiting', direction: 'input' })
    expect(nodeActivity(NODES[5], { connections }).state).toBe('running')
  })

  it('keeps the illustrated amber light under a live indicator even without health', () => {
    const cline = NODES[4]
    expect(cline.curve.slice(0, 2)).toEqual([1175.5, 359.5])
    expect(nodeActivity(cline).state).toBe('offline')
    expect(nodeActivity(cline, { tools: [{ name: 'cline', status: 'queued' }] }).state).toBe('awaiting')
  })

  it('reserves pulses for activity and steady glow for errors', () => {
    expect(NODE_STYLE.running.pulse).toBeGreaterThan(0)
    expect(NODE_STYLE.awaiting.pulse).toBeGreaterThan(NODE_STYLE.running.pulse)
    expect(NODE_STYLE.idle).toMatchObject({ pulse: 0, opacity: 0.4, glow: 0 })
    expect(NODE_STYLE.error.pulse).toBe(0)
    expect(NODE_STYLE.error.glow).toBeGreaterThan(0)
    expect(NODE_STYLE.offline).toMatchObject({ pulse: 0, glow: 0 })
  })
})

describe('flow schedule and paths', () => {
  const all = (state: NodeState): Activity[] => NODES.map(() => ({ state }))

  it('never creates dots for idle, failed, missing or offline nodes', () => {
    expect(flowDots([])).toEqual([])
    expect(flowDots([{ state: 'idle' }, { state: 'error' }, { state: 'offline' }])).toEqual([])
  })

  it('keeps directionless activity balanced instead of implying a one-way measurement', () => {
    expect(flowDots([{ state: 'running' }]).map((dot) => dot.direction)).toEqual(['input', 'output'])
  })

  it('caps and staggers particles, with slower amber travel on every waiting link', () => {
    const running = flowDots(all('running'))
    const awaiting = flowDots(all('awaiting'))
    expect(running.length).toBeLessThanOrEqual(MAX_DOTS)
    expect(new Set(running.map((dot) => dot.curve)).size).toBe(NODES.length)
    expect(new Set(running.map((dot) => dot.phase)).size).toBe(running.length)
    expect(new Set(running.map((dot) => dot.radius)).size).toBeGreaterThan(1)
    running.forEach((dot, index) => {
      expect(dot.color).toBe(NODE_STYLE.running.color)
      expect(awaiting[index].color).toBe(NODE_STYLE.awaiting.color)
      expect(awaiting[index].duration).toBeGreaterThan(dot.duration)
    })
  })

  it.each(['input', 'output'] as const)('follows only the reported %s direction', (direction) => {
    const dots = flowDots([{ state: 'running', direction }])
    expect(dots.length).toBeGreaterThan(0)
    expect(dots.every((dot) => dot.direction === direction)).toBe(true)
    const start = flowPosition(0, direction)
    const end = flowPosition(1, direction)
    expect(start).toBe(direction === 'input' ? 0 : 1)
    expect(end).toBe(direction === 'input' ? 1 : 0)
    for (let step = 1; step <= 100; step++) {
      const delta = flowPosition(step / 100, direction) - flowPosition((step - 1) / 100, direction)
      expect(Math.sign(delta)).toBe(direction === 'input' ? 1 : -1)
    }
  })

  it('matches both ends and the cubic midpoint, with eased and faded ends', () => {
    for (const { curve } of NODES) {
      for (const axis of [0, 1] as const) {
        expect(curveAxis(curve, 0, axis)).toBe(curve[axis])
        expect(curveAxis(curve, 1, axis)).toBe(curve[axis + 6])
        expect(curveAxis(curve, 0.5, axis)).toBeCloseTo(
          (curve[axis] + 3 * curve[axis + 2] + 3 * curve[axis + 4] + curve[axis + 6]) / 8,
        )
      }
    }
    expect(flowPosition(0.25, 'input')).toBeLessThan(0.25)
    expect([0, 0.5, 1].map(flowOpacity)).toEqual([0, 1, 0])
  })
})
