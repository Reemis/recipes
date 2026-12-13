import type { FileContext } from '@repo/db/schema'

/** Limity, které zná i prohlížeč (kontrola před odesláním). Server je hlídá znovu. */
export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024

export const CONTEXT_MIME_TYPES: Record<FileContext, readonly string[]> = {
    avatar: ['image/jpeg', 'image/png', 'image/webp'],
}

export const formatBytes = (bytes: number) => `${Math.round(bytes / (1024 * 1024))} MB`
