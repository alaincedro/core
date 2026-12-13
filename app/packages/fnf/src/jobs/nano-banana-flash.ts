import { defineJob } from '../define-job'
import {
  finalizeNanoBanana,
  nanoBananaCredits,
  nanoBananaMedia,
  nanoBananaSettings,
  NanoBananaAspectRatio,
  type NanoBananaResolution,
  validateNanoBanana,
} from './nano-banana-shared'

export { NanoBananaAspectRatio as NanoBananaFlashAspectRatio }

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
    media: nanoBananaMedia('medias', 'wrapped'),
    settings: nanoBananaSettings(),
  },
  credits: ({ settings }) => nanoBananaCredits(settings, CREDITS_PER_IMAGE),
  validate: ({ prompt, settings }) => validateNanoBanana(prompt, settings),
  finalize: (wire, input) => finalizeNanoBanana(wire, input, false),
})
