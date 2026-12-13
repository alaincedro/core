import { z } from '../z'

/** Shared settings fixture for tests that exercise the same demo video schema. */
export function createDemoVideoSettings() {
  return {
    duration: z.duration({ values: [5, 10] }),
    aspectRatio: z.aspectRatio(['1:1', '16:9']),
    resolution: z._default(z.enum(['720p', '1080p']), '720p'),
  }
}
