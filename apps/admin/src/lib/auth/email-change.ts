import 'server-only'

import { getSessionCookie } from 'better-auth/cookies'
import * as z from 'zod'

import { users } from '@repo/data-access'
import { EmailChangedEmail, sendEmail } from '@repo/email'

/** Obsah odkazu změny e-mailu, jak ho podepisuje better-auth (`email` je současná adresa). */
const emailChangeTokenSchema = z.object({
    userId: z.string(),
    email: z.string(),
    updateTo: z.string(),
    iat: z.number(),
})

export type EmailChangeToken = z.infer<typeof emailChangeTokenSchema>

/**
 * Obsah odkazu změny e-mailu bez ověření podpisu (ten kontroluje better-auth), `null` u jiného
 * nebo nečitelného tokenu.
 */
export const readEmailChangeToken = (token: unknown): EmailChangeToken | null => {
    if (typeof token !== 'string') {
        return null
    }

    try {
        const payload: unknown = JSON.parse(
            Buffer.from(token.split('.')[1] ?? '', 'base64url').toString(),
        )

        return emailChangeTokenSchema.safeParse(payload).data ?? null
    } catch {
        return null
    }
}

/**
 * Platí odkaz pro rozpracovanou změnu? Jen pro uloženou novou adresu, ze současné adresy a vydaný
 * po poslední žádosti. Zrušená změna (i změnou hesla) a starší žádosti tak neprojdou, přestože
 * token better-auth podepsal a ještě nevypršel.
 */
export const isEmailChangeCurrent = async (token: EmailChangeToken) => {
    const change = await users.getEmailChange(token.userId)

    if (!change?.pendingEmail || !change.emailChangeRequestedAt) {
        return false
    }

    return (
        change.pendingEmail === token.updateTo &&
        change.email === token.email &&
        token.iat * 1000 >= change.emailChangeRequestedAt.getTime()
    )
}

/**
 * Po ověření nové adresy (better-auth e-mail už přepsal): zruší rozpracovanou změnu, odhlásí
 * ostatní zařízení a upozorní původní adresu. Session, ze které uživatel odkaz otevřel, zůstane.
 */
export const completeEmailChange = async (request: Request | undefined) => {
    const token = readEmailChangeToken(
        request ? new URL(request.url).searchParams.get('token') : null,
    )

    if (!token) {
        return
    }

    // Cookie je `token.podpis`, session v DB nese jen token.
    const sessionToken = request ? (getSessionCookie(request)?.split('.')[0] ?? null) : null

    await users.finishEmailChange(token.userId, sessionToken)

    void sendEmail(
        token.email,
        'E-mail k účtu byl změněn',
        EmailChangedEmail({ newEmail: token.updateTo }),
    ).catch((error: unknown) => console.error('[auth] Upozornění na změnu e-mailu selhalo:', error))
}
