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

export { NanoBananaAspectRatio as NanoBanana2AspectRatio }

const CREDITS_PER_IMAGE: Record<NanoBananaResolution, number> = {
  '1k': 2,
  '2k': 2,
  '4k': 4,
}

/**
 * Nano Banana Pro. Grounded in fnf-web's `job-image-nano-banana-2` module.
 * The app submits `/jobs/nano-banana-2` with `input_images` kept as a bare
 * array. Public settings carry ONLY user generation input — the product's
 * surface/billing markers (application_slug, is_draw/is_ugc/…, use_unlim,
 * use_seedream_bonus) are not part of the SDK surface; deliberate raw wire
 * fields belong in `extra`.
 */
export const nanoBanana2 = defineJob({
  jobSetType: 'nano_banana_2',
  outputType: 'image',
  params: {
    prompt: true,
    media: nanoBananaMedia('input_images', 'unwrapped'),
    settings: nanoBananaSettings(),
  },
  credits: ({ settings }) => nanoBananaCredits(settings, CREDITS_PER_IMAGE),
  validate: ({ prompt, settings }) => validateNanoBanana(prompt, settings),
  finalize: (wire, input) => finalizeNanoBanana(wire, input, true),
})
