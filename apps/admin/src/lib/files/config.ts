import 'server-only'

import path from 'node:path'

import type { FileContext } from '@repo/db/schema'

import { env } from '@/env'

import { CONTEXT_MIME_TYPES, MAX_UPLOAD_BYTES } from './limits'

type ContextConfig = {
    mimeTypes: readonly string[]
    /** Odstranit z obrázku metadata (EXIF s polohou, zařízení), originál je veřejný. */
    stripMetadata: boolean
}

// Složka je běhová konfigurace mimo build, bez vyřazení by Turbopack přibalil celý projekt.
const storageDir = path.resolve(/* turbopackIgnore: true */ env.FILES_STORAGE_DIR ?? 'storage')

export const filesConfig = {
    paths: {
        /** Originály, adresy na ně vedou jen přes `/api/files`. */
        originals: path.join(storageDir, 'originals'),
        /** Vygenerované varianty a pracovní kopie velkých obrázků. */
        cache: path.join(storageDir, 'cache'),
    },
    contexts: {
        avatar: { mimeTypes: CONTEXT_MIME_TYPES.avatar, stripMetadata: true },
    } satisfies Record<FileContext, ContextConfig>,
    limits: {
        maxFileSize: MAX_UPLOAD_BYTES,
        /** Strop šířky a výšky varianty z adresy (veřejná routa, ochrana proti DoS). */
        maxImageDimension: 4096,
        /** Strop dekódovaného obrázku pro Sharp, 100 Mpx je zhruba 400 MB v paměti. */
        maxInputPixels: 100_000_000,
        /** Výřez je v procentech, nad 100 je plátno větší než obrázek. */
        maxCropPercent: 400,
        /** Limit systému souborů je 255 B a varianta k názvu přidává transformace. */
        maxFilenameBytes: 200,
    },
    /**
     * Pracovní kopie velkých originálů: varianty vznikají z ní, ne z plného rozlišení.
     * Rozměr je v názvu souboru, jeho změna staré kopie zneplatní.
     */
    baseImage: { maxDimension: 2560, quality: 90 },
}

/** Obrázky, které umí Sharp zpracovat na varianty. */
export const TRANSFORMABLE_MIME_TYPES = [
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/avif',
    'image/heic',
    'image/heif',
    'image/gif',
]

export const MIME_EXTENSIONS: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/avif': 'avif',
    'image/heic': 'heic',
    'image/heif': 'heif',
    'image/gif': 'gif',
}

export const FORMAT_MIME_TYPES = {
    webp: 'image/webp',
    jpg: 'image/jpeg',
    png: 'image/png',
    avif: 'image/avif',
}
