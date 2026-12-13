import { cropSchema, removeAvatar, saveAvatar } from '@/features/profile/avatar'
import { getServerSession } from '@/lib/auth/session'

const UNEXPECTED_ERROR = 'Nastala neočekávaná chyba, zkuste to prosím znovu'

const parseCrop = (value: FormDataEntryValue | null) => {
    try {
        return cropSchema.safeParse(JSON.parse(typeof value === 'string' ? value : ''))
    } catch {
        return cropSchema.safeParse(null)
    }
}

/**
 * Nahrání fotky s výřezem (`file` a `crop`), nebo jen nový výřez (`crop`). Route handler místo
 * server akce: soubor přichází jako `multipart/form-data` a server akce mají limit těla 1 MB.
 */
export const POST = async (request: Request) => {
    const session = await getServerSession()

    if (!session) {
        return Response.json({ error: 'Musíte být přihlášeni' }, { status: 401 })
    }

    const form = await request.formData().catch(() => null)
    const crop = parseCrop(form?.get('crop') ?? null)

    if (!form || !crop.success) {
        return Response.json({ error: 'Neplatný výřez fotky' }, { status: 400 })
    }

    const file = form.get('file')

    try {
        const result = await saveAvatar(
            session.user.id,
            file instanceof File && file.size > 0 ? file : null,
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
