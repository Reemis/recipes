import { cropFieldSchema, removeAvatar, saveAvatar } from '@/features/profile/avatar'
import { getServerSession } from '@/lib/auth/session'
import { MAX_UPLOAD_BYTES } from '@/lib/files/limits'

const UNEXPECTED_ERROR = 'Nastala neočekávaná chyba, zkuste to prosím znovu'

/** Rezerva na hranice a hlavičky `multipart/form-data` kolem souboru. */
const MAX_BODY_BYTES = MAX_UPLOAD_BYTES + 64 * 1024

/**
 * Nahrání fotky s výřezem (`file` a `crop`), nebo jen nový výřez (`crop`). Route handler místo
 * server akce: soubor přichází jako `multipart/form-data` a server akce mají limit těla 1 MB.
 */
export const POST = async (request: Request) => {
    const session = await getServerSession()

    if (!session) {
        return Response.json({ error: 'Musíte být přihlášeni' }, { status: 401 })
    }

    // `formData()` načte celé tělo do paměti, velikost se proto hlídá dřív. Prohlížeč délku
    // u `FormData` posílá vždy, tělo bez ní (chunked) se odmítne.
    const length = Number(request.headers.get('content-length'))

    if (!length || length > MAX_BODY_BYTES) {
        return Response.json({ error: 'Fotka je příliš velká' }, { status: 413 })
    }

    const form = await request.formData().catch(() => null)
    const crop = cropFieldSchema.safeParse(form?.get('crop'))

    if (!form || !crop.success) {
        return Response.json({ error: 'Neplatný výřez fotky' }, { status: 400 })
    }

    const file = form.get('file')

    try {
        const result = await saveAvatar(
            session.user.id,
            file instanceof File ? file : null,
            crop.data,
        )

        return result.ok
            ? Response.json({ image: result.image })
            : Response.json({ error: result.error }, { status: 400 })
    } catch (error) {
        console.error('[avatar]', error)

        return Response.json({ error: UNEXPECTED_ERROR }, { status: 500 })
    }
}

export const DELETE = async () => {
    const session = await getServerSession()

    if (!session) {
        return Response.json({ error: 'Musíte být přihlášeni' }, { status: 401 })
    }

    try {
        await removeAvatar(session.user.id)

        return Response.json({ image: null })
    } catch (error) {
        console.error('[avatar]', error)

        return Response.json({ error: UNEXPECTED_ERROR }, { status: 500 })
    }
}
