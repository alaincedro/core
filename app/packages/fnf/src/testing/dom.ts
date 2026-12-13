/** Stub the structural DOM used by the SDK's image-dimension resolver. */
export function stubDom(loads: boolean[]) {
  const attempts = { count: 0 }
  class FakeImage {
    naturalWidth = 800
    naturalHeight = 600
    onload: (() => void) | null = null
    onerror: (() => void) | null = null
    #src = ''

    get src() {
      return this.#src
    }

    set src(value: string) {
      this.#src = value
      const ok = loads[Math.min(attempts.count++, loads.length - 1)]
      queueMicrotask(() => (ok ? this.onload?.() : this.onerror?.()))
    }
  }
  ;(globalThis as Record<string, unknown>).Image = FakeImage
  ;(globalThis as Record<string, unknown>).document = { createElement: () => ({}) }
  return {
    attempts,
    restore: () => {
      delete (globalThis as Record<string, unknown>).Image
      delete (globalThis as Record<string, unknown>).document
    },
  }
}
