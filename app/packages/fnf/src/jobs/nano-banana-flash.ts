import { defineJob } from '../define-job'
import { dimensionsWithin } from '../groups/media'
import { z } from '../z'
import {
  finalizeNanoBanana,
  nanoBananaCredits,
  NANO_BANANA_ASPECT_RATIO_VALUES,
  NanoBananaAspectRatio,
} from './nano-banana-shared'

export { NanoBananaAspectRatio as NanoBananaFlashAspectRatio }

const MAX_PROMPT_CHARACTERS = 15_000

const CREDITS_PER_IMAGE: Record<NanoBananaResolution, number> = {
  '1k': 1.5,
  '2k': 2,
  '4k': 3,
}

/**
 * Nano Banana 2. Grounded in fnf-web's `job-image-nano-banana-flash` module.
 * This is separate from Nano Banana Pro: it posts to `/jobs/v2/nano_banana_flash`
 * and uses wrapped `medias` rather than bare `input_images`.
 */
export const nanoBananaFlash = defineJob({
  jobSetType: 'nano_banana_flash',
  outputType: 'image',
  params: {
    prompt: true,
    media: {
      field: 'medias',
      format: 'wrapped',
      roles: ['image'],
      counts: { image: { max: 14 } },
      rules: [dimensionsWithin(['image'], { minSide: 128 })],
    },
    settings: {
      aspectRatio: z.wire('aspect_ratio', z._default(z.aspectRatio(NANO_BANANA_ASPECT_RATIO_VALUES), '3:4')),
      resolution: z._default(z.enum(['1k', '2k', '4k']), '1k'),
      batchSize: z.wire('batch_size', z._default(z.number(), 1)),
    },
  },
  credits: ({ settings }) => nanoBananaCredits(settings, CREDITS_PER_IMAGE),
  validate: ({ prompt, settings }) => validateNanoBanana(prompt, settings),
  finalize: (wire, input) => finalizeNanoBanana(wire, input, false),
})
