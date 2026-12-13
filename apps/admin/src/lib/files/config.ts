import 'server-only'

import path from 'node:path'

import type { FileContext } from '@repo/db/schema'
import type { ImageFormat } from '@repo/files'

import { env } from '@/env'

import { CONTEXT_MIME_TYPES, MAX_UPLOAD_BYTES, type ImageMimeType } from './limits'

type ContextConfig = {
    mimeTypes: readonly ImageMimeType[]
    /** Odstranit z obrázku metadata (EXIF s polohou, zařízení), originál je veřejný. */
    stripMetadata: boolean
    /** Strop rozlišení nahraného obrázku. */
    maxPixels: number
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
        // Avatar je čtverec 256 px, větší fotka (50 Mpx má i 48Mpx mobil) jen zabírá paměť.
        avatar: {
            mimeTypes: CONTEXT_MIME_TYPES.avatar,
            stripMetadata: true,
            maxPixels: 50_000_000,
        },
    } satisfies Record<FileContext, ContextConfig>,
    limits: {
        maxFileSize: MAX_UPLOAD_BYTES,
        /** Strop šířky a výšky varianty z adresy (veřejná routa, ochrana proti DoS). */
        maxImageDimension: 4096,
        /** Strop dekódovaného obrázku pro Sharp, 100 Mpx je zhruba 400 MB v paměti. */
        maxInputPixels: 100_000_000,
        /** Výřez je v procentech, nad 100 je plátno větší než obrázek. */
        maxCropPercent: 400,
        /**
         * Limit systému souborů je 255 B. Nejdelší varianta přidá k názvu kolem 50 B transformací
         * a dočasný soubor při zápisu dalších 13 B.
         */
        maxFilenameBytes: 180,
        /**
         * Varianty jednoho souboru v cache. Adresy jsou veřejné a kombinací rozměrů je nekonečně,
         * další varianty se vyrobí, ale neuloží (disk nejde zaplnit).
         */
        maxCachedVariants: 100,
        /** Souběžně generované varianty v procesu (Sharp zabere procesor i paměť). */
        maxConcurrentVariants: 2,
        /** Požadavky čekající na generování, další dostanou 503. */
        maxQueuedVariants: 20,
    },
    /**
     * Pracovní kopie velkých originálů: varianty vznikají z ní, ne z plného rozlišení.
     * Rozměr je v názvu souboru, jeho změna staré kopie zneplatní.
     */
    baseImage: { maxDimension: 2560, quality: 90 },
}

export const MIME_EXTENSIONS = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
} satisfies Record<ImageMimeType, ImageFormat>

export const FORMAT_MIME_TYPES = {
    webp: 'image/webp',
    jpg: 'image/jpeg',
    png: 'image/png',
    avif: 'image/avif',
} satisfies Record<ImageFormat, string>
