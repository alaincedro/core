import type { MediaRef } from '../types'
import type { MediaContext, MediaListOptions, MediaListResult } from './types'
import { observeAsync } from '../observability'
import { REF_TYPE_BY_UPLOAD } from './types'
import { buildCursorPage, cursorPageAttributes } from '../pagination'

interface RawMediaItem {
  id: string
  url?: string
  type?: string
  created_at?: number
}

export async function listMedia(ctx: MediaContext, opts: MediaListOptions): Promise<MediaListResult> {
  return observeAsync(ctx.observability, 'fnf.media.list', {
    media_type: opts.type,
    ...(opts.size !== undefined ? { size: opts.size } : {}),
    ...(opts.cursor !== undefined ? { has_cursor: true } : {}),
  }, async () => {
    const body = (await ctx.mediaAdapter.listMedia(opts) ?? {}) as {
      items?: RawMediaItem[]
      medias?: RawMediaItem[]
      next_cursor?: string | number | null
      cursor?: string | number | null
    }
    const items: MediaRef[] = (body.items ?? body.medias ?? []).map(m => ({
      id: m.id,
      // Same vocabulary as get/upload: backend discriminator first, plane fallback.
      type: m.type ?? REF_TYPE_BY_UPLOAD[opts.type],
      ...(m.url ? { url: m.url } : {}),
    }))
    return buildCursorPage(items, body.next_cursor ?? body.cursor)
  }, {
    successAttributes: cursorPageAttributes,
  })
}
