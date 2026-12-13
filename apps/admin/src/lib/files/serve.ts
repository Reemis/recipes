import 'server-only'

import { files } from '@repo/data-access'
import {
    buildVariantFilename,
    DEFAULT_TRANSFORMS,
    filenameStem,
    FILES_ROUTE,
    isImageFormat,
    parseVariantFilename,
    type ImageTransforms,
} from '@repo/files'

import { filesConfig, FORMAT_MIME_TYPES } from './config'
import {
    BASE_IMAGE_PATH,
    baseImageSatisfies,
    generateBaseImage,
    generatePlaceholder,
    getBaseImageSize,
    processImage,
} from './images'
import { isImageMimeType } from './limits'
import { parseRange } from './range'
import { isMissingFileError } from './storage'
import { storage } from './upload'
import { validateTransforms } from './validators'

const { limits } = filesConfig

/** Obsah pod `hashPath` se nikdy nemění (nahrazení dá nové umístění), cache smí být navždy. */
const IMMUTABLE = 'public, max-age=31536000, immutable'

/** `ab/cd/<uuid>`, jak ho skládá `storeUpload`. Jiný tvar nemá cenu hledat v databázi. */
const HASH_PATH_PATTERN =
    /^[0-9a-f]{2}\/[0-9a-f]{2}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

const notFound = () => new Response('Not Found', { status: 404 })

/** `If-None-Match` může nést seznam, slabé značky (`W/"…"`, proxy) i `*`. */
const matchesEtag = (header: string | null, etag: string) =>
    header
        ?.split(',')
        .map(tag => tag.trim().replace(/^W\//, ''))
        .some(tag => tag === '*' || tag === etag) ?? false

/** Originál streamem, s podporou `Range` (jeden rozsah) a `If-None-Match`. */
const serveOriginal = async (request: Request, file: files.FileRecord) => {
    const path = `${file.hashPath}/${file.filename}`
    const size = await storage.originals.size(path)
    const etag = `"${file.hash}"`

    if (matchesEtag(request.headers.get('if-none-match'), etag)) {
        return new Response(null, {
            status: 304,
            headers: { ETag: etag, 'Cache-Control': IMMUTABLE },
        })
    }

    const headers: Record<string, string> = {
        'Content-Type': file.mimeType,
        'Content-Length': String(size),
        'Cache-Control': IMMUTABLE,
        'X-Content-Type-Options': 'nosniff',
        'Accept-Ranges': 'bytes',
        ETag: etag,
    }

    // `If-Range` s jinou verzí znamená poslat celý soubor.
    const ifRange = request.headers.get('if-range')
    const range =
        !ifRange || ifRange === etag ? parseRange(request.headers.get('range'), size) : null

    if (range === 'unsatisfiable') {
        return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } })
    }

    if (range) {
        headers['Content-Range'] = `bytes ${range.start}-${range.end}/${size}`
        headers['Content-Length'] = String(range.end - range.start + 1)
        // Komprese by částečnou odpověď zkomprimovala a délka by nesouhlasila.
        headers['Cache-Control'] += ', no-transform'

        return new Response(storage.originals.readStream(path, range), { status: 206, headers })
    }

    return new Response(storage.originals.readStream(path), { status: 200, headers })
}

const imageResponse = (buffer: Buffer, transforms: ImageTransforms | null, cacheControl: string) =>
    new Response(new Uint8Array(buffer), {
        status: 200,
        headers: {
            'Content-Type': FORMAT_MIME_TYPES[transforms?.format ?? DEFAULT_TRANSFORMS.format],
            'Content-Length': String(buffer.length),
            'Cache-Control': cacheControl,
            'X-Content-Type-Options': 'nosniff',
        },
    })

/** Zástupný obrázek jen krátce v cache, soubor se může objevit (sdílená databáze, obnova). */
const servePlaceholder = async (transforms: ImageTransforms | null) =>
    imageResponse(await generatePlaceholder(transforms), transforms, 'public, max-age=60')

/** Soubor je pořád živý a se stejným obsahem (kontrola před zápisem varianty do cache). */
const isCurrent = async (file: files.FileRecord) =>
    (await files.getFileById(file.id))?.hashPath === file.hashPath

/** Zápis do cache je jen úspora, jeho selhání (plný disk, práva) odpověď neshodí. */
const saveToCache = async (path: string, buffer: Buffer) => {
    await storage.cache
        .save(path, buffer)
        .catch((error: unknown) => console.error('[files] Zápis do cache selhal:', path, error))
}

/** Souběžné požadavky na stejnou variantu nebo kopii ji v procesu generují jen jednou. */
const inFlight = new Map<string, Promise<Buffer>>()

const once = (key: string, generate: () => Promise<Buffer>) => {
    const pending = inFlight.get(key) ?? generate()

    if (!inFlight.has(key)) {
        inFlight.set(key, pending)
        void pending.catch(() => undefined).then(() => inFlight.delete(key))
    }

    return pending
}

/** Plná fronta generování, požadavek dostane 503. */
class GenerationBusyError extends Error {}

let runningGenerations = 0
const waitingGenerations: (() => void)[] = []

/**
 * Strop souběžně generovaných variant: Sharp vytíží procesor i paměť a adresy jsou veřejné.
 * Uvolněné místo dostane rovnou další čekající.
 */
const withGenerationSlot = async (generate: () => Promise<Buffer>) => {
    if (runningGenerations < limits.maxConcurrentVariants) {
        runningGenerations++
    } else if (waitingGenerations.length >= limits.maxQueuedVariants) {
        throw new GenerationBusyError()
    } else {
        await new Promise<void>(resolve => waitingGenerations.push(resolve))
    }

    try {
        return await generate()
    } finally {
        const next = waitingGenerations.shift()

        if (next) {
            next()
        } else {
            runningGenerations--
        }
    }
}

const readOriginal = (file: files.FileRecord) =>
    storage.originals.read(`${file.hashPath}/${file.filename}`)

/**
 * Zdroj varianty: pracovní kopie, když na požadovaný rozměr stačí, jinak originál. Chybějící
 * kopii vytvoří. Chybějící originál propadne výš (zástupný obrázek).
 */
const resolveSource = async (file: files.FileRecord, transforms: ImageTransforms) => {
    const baseSize = getBaseImageSize(file)

    if (!baseSize || !baseImageSatisfies(transforms, baseSize)) {
        return readOriginal(file)
    }

    const basePath = `${file.hashPath}/${BASE_IMAGE_PATH}`
    const cached = await storage.cache.read(basePath).catch(() => null)

    if (cached) {
        return cached
    }

    try {
        return await once(basePath, async () => {
            const base = await generateBaseImage(await readOriginal(file))

            if (await isCurrent(file)) {
                await saveToCache(basePath, base)
            }

            return base
        })
    } catch (error) {
        if (isMissingFileError(error)) {
            throw error
        }

        // Selhání kopie požadavek neshodí, varianta vznikne z originálu.
        return readOriginal(file)
    }
}

const serveVariant = async (file: files.FileRecord, transforms: ImageTransforms) => {
    // Klíč varianty z názvu v databázi, ne z adresy: libovolný název míří na stejnou variantu
    // (cache neroste) a staré adresy po přejmenování dál fungují.
    const cachePath = `${file.hashPath}/${buildVariantFilename(filenameStem(file.filename), transforms)}`
    const cached = await storage.cache.read(cachePath).catch(() => null)

    if (cached) {
        return imageResponse(cached, transforms, IMMUTABLE)
    }

    try {
        const buffer = await once(cachePath, () =>
            withGenerationSlot(async () => {
                const variant = await processImage(
                    await resolveSource(file, transforms),
                    transforms,
                )

                // Smazaný nebo nahrazený během generování: varianta by v cache zůstala osiřelá.
                // Nad stropem variant se už neukládá, jen vrací.
                const cacheable =
                    (await isCurrent(file)) &&
                    (await storage.cache.countFiles(file.hashPath)) < limits.maxCachedVariants

                if (cacheable) {
                    await saveToCache(cachePath, variant)
                }

                return variant
            }),
        )

        return imageResponse(buffer, transforms, IMMUTABLE)
    } catch (error) {
        if (error instanceof GenerationBusyError) {
            return new Response('Service Unavailable', {
                status: 503,
                headers: { 'Retry-After': '5' },
            })
        }

        if (!isMissingFileError(error)) {
            console.error('[files] Variantu se nepodařilo vytvořit:', file.hashPath, error)
        }

        return servePlaceholder(transforms)
    }
}

/**
 * `GET /api/files/{ab}/{cd}/{uuid}/{název}`: originál, nebo varianta podle transformací v názvu
 * (`foto.160x160.cover.webp`, jen převod formátu `foto.avif`), vyrobená při prvním požadavku
 * a uložená do cache. Adresa obsahu před nahrazením vede dočasným přesměrováním na aktuální.
 */
export const serveFile = async (request: Request, segments: string[]) => {
    if (segments.length !== 4) {
        return notFound()
    }

    const filename = segments[3] ?? ''
    const hashPath = segments.slice(0, 3).join('/')

    // Segment je už dekódovaný, `%2F` by z názvu udělal cestu mimo složku souboru.
    if (!HASH_PATH_PATTERN.test(hashPath) || /[/\\\0]/.test(filename)) {
        return notFound()
    }

    const file = await files.getFileByHashPath(hashPath)

    if (!file) {
        const current = await files.getFileByPreviousHashPath(hashPath)

        if (!current) {
            return notFound()
        }

        // Relativní adresa funguje i přes přesměrování z webu na admin.
        return new Response(null, {
            status: 307,
            headers: {
                Location: `${FILES_ROUTE}/${current.hashPath}/${encodeURIComponent(filename)}`,
                'Cache-Control': 'public, max-age=300',
            },
        })
    }

    if (!isImageMimeType(file.mimeType)) {
        return notFound()
    }

    // Název shodný s databází je originál, i když vypadá jako varianta (`banner.1920x1080.jpg`).
    // Jiný název bez transformací s příponou formátu je převod formátu.
    const parsed = filename === file.filename ? null : parseVariantFilename(filename)
    const transforms =
        parsed?.transforms ??
        (parsed && isImageFormat(parsed.extension)
            ? { format: parsed.extension, quality: DEFAULT_TRANSFORMS.quality }
            : null)

    // Neplatné parametry jsou chyba klienta, routa je veřejná a jinak by šla zneužít.
    if (transforms && !validateTransforms(transforms).valid) {
        return new Response('Bad Request', { status: 400 })
    }

    if (transforms) {
        return serveVariant(file, transforms)
    }

    try {
        return await serveOriginal(request, file)
    } catch (error) {
        if (isMissingFileError(error)) {
            return servePlaceholder(null)
        }

        console.error('[files] Originál se nepodařilo načíst:', file.hashPath, error)

        return new Response('Internal Server Error', { status: 500 })
    }
}
