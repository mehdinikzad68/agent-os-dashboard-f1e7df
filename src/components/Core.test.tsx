import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Core } from './Core'
import { startRelief } from './coreMotion'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('hologram fallback', () => {
  it.each(['absent', 'blocked'])('leaves the base image alone when WebGL2 is %s', (mode) => {
    const getContext = vi.fn(() => {
      if (mode === 'blocked') throw new Error('WebGL2 unavailable')
      return null
    })
    const canvas = { getContext } as unknown as HTMLCanvasElement
    const image = Object.freeze({ src: '/assets/hologram-reference.jpg' }) as unknown as HTMLImageElement
    expect(startRelief(canvas, image)).toBeUndefined()
    expect(getContext).toHaveBeenCalledWith('webgl2', expect.any(Object))
  })

  it.each([true, false])('keeps the photo and all six indicators with reduced motion = %s', (matches) => {
    vi.stubGlobal('matchMedia', () => ({ matches }))
    const markup = renderToStaticMarkup(<Core home health={{ active_executor: 'cline' }} />)
    expect(markup).toContain('src="/assets/hologram-reference.jpg"')
    expect(markup.match(/data-node=/g)).toHaveLength(6)
    expect(markup.match(/data-state="running"/g)).toHaveLength(1)
    expect(markup.match(/<canvas/g) ?? []).toHaveLength(matches ? 0 : 2)
  })
})
