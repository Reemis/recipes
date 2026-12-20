import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { APIError, createAuthMiddleware } from 'better-auth/api'

import { users as userAccess } from '@repo/data-access'
import { accounts, db, eq, rateLimits, sessions, users, verifications } from '@repo/db'
import {
    EmailChangeConfirmationEmail,
    EmailVerificationEmail,
    PasswordResetEmail,
    sendEmail,
} from '@repo/email'

import { env } from '@/env'
import { urls } from '@/lib/urls'

import { completeEmailChange, isEmailChangeCurrent, readEmailChangeToken } from './email-change'

const baseURL = env.NEXT_PUBLIC_ADMIN_URL

export const auth = betterAuth({
    baseURL,
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(db, {
        provider: 'pg',
        schema: {
            user: users,
            session: sessions,
            account: accounts,
            verification: verifications,
            rateLimit: rateLimits,
        },
    }),
    user: {
        additionalFields: {
            role: { type: 'string', required: false, input: false },
            lastLoginAt: { type: 'date', required: false, input: false },
            deletedAt: { type: 'date', required: false, input: false },
        },
        // Změna e-mailu jen ze serverové akce (po ověření hesla, HTTP cesta je zakázaná níže):
        // nejdřív potvrzení ze současné adresy, pak ověření nové (`sendVerificationEmail`).
        changeEmail: {
            enabled: true,
            sendChangeEmailConfirmation: async ({ user, newEmail, url }) => {
                void sendEmail(
                    user.email,
                    'Potvrzení změny e-mailu',
                    EmailChangeConfirmationEmail({ newEmail, confirmUrl: url }),
                ).catch(error => console.error('[auth] Potvrzení změny e-mailu selhalo:', error))
            },
        },
    },
    // Ověření e-mailu aplikace používá jen pro novou adresu při změně e-mailu.
    emailVerification: {
        expiresIn: 30 * 60,
        sendVerificationEmail: async ({ user, url }) => {
            void sendEmail(
                user.email,
                'Ověření nového e-mailu',
                EmailVerificationEmail({ verifyUrl: url }),
            ).catch(error => console.error('[auth] Ověření nového e-mailu selhalo:', error))
        },
        afterEmailVerification: async (_user, request) => {
            await completeEmailChange(request)
        },
    },
    emailAndPassword: {
        enabled: true,
        // Účet vzniká jen z pozvánky, přihlásí se až uživatel sám. Bez toho by aktivace založila
        // nepoužitou session a vyplnila „Poslední přihlášení“.
        autoSignIn: false,
        minPasswordLength: 8,
        maxPasswordLength: 128,
        revokeSessionsOnPasswordReset: true,
        sendResetPassword: async ({ user, url }) => {
            // Bez await: doba odpovědi nesmí prozradit, jestli účet existuje.
            // Smazaný účet e-mail nedostane, odpověď API je pro něj stejná.
            void db.query.users
                .findFirst({ columns: { deletedAt: true }, where: eq(users.id, user.id) })
                .then(account => {
                    if (account?.deletedAt) {
                        return
                    }

                    return sendEmail(
                        user.email,
                        'Obnovení hesla',
                        PasswordResetEmail({ resetUrl: url }),
                    )
                })
                .catch(error => console.error('[auth] E-mail pro obnovu hesla selhal:', error))
        },
    },
    verification: {
        // Tokeny (odkazy pro obnovu hesla) jsou v DB jen jako hash. Starší záznamy better-auth
        // najde i v čitelné podobě, takže dřív vydané odkazy dál platí.
        storeIdentifier: 'hashed',
    },
    session: {
        expiresIn: 60 * 60 * 24 * 7,
        updateAge: 60 * 60 * 24,
    },
    // Ve výchozím stavu běží jen v produkci. Počítadla v DB přežijí restart aplikace.
    rateLimit: {
        enabled: true,
        storage: 'database',
        window: 60,
        max: 100,
        customRules: {
            '/sign-in/*': { window: 60, max: 5 },
            '/request-password-reset': { window: 60, max: 3 },
            '/change-password': { window: 60, max: 5 },
        },
    },
    hooks: {
        // Registrace přes HTTP je zakázaná. Ze serveru (auth.api.signUpEmail, bez request) projde.
        // Úprava uživatele taky: jméno a fotka mají vlastní validaci (profil a `/api/profile/avatar`),
        // `/update-user` by přijal libovolné jméno i adresu obrázku z cizího serveru.
        before: createAuthMiddleware(async ctx => {
            if (ctx.path.startsWith('/sign-up') && ctx.request) {
                throw new APIError('FORBIDDEN', { message: 'Registrace není povolená' })
            }

            // Změna e-mailu vyžaduje heslo, ověřuje ho serverová akce profilu. Ověřovací e-mail
            // se posílá jen v rámci změny.
            const serverOnly = ['/update-user', '/change-email', '/send-verification-email']

            if (serverOnly.includes(ctx.path) && ctx.request) {
                throw new APIError('FORBIDDEN', { message: 'Tato akce touto cestou není povolená' })
            }

            // Odkaz změny e-mailu platí jen pro poslední nezrušenou žádost (better-auth tokeny
            // nikde neeviduje, platnost by jinak skončila až vypršením).
            if (ctx.path === '/verify-email') {
                const token = readEmailChangeToken(ctx.query?.token)

                if (token && !(await isEmailChangeCurrent(token))) {
                    throw ctx.redirect(`${baseURL}${urls.profile()}?emailChange=invalid`)
                }
            }

            // Obnova hesla ruší rozpracovanou změnu e-mailu (útočník by ji jinak dokončil po
            // převzetí účtu zpět). Token obnovy v DB nese id uživatele.
            if (ctx.path === '/reset-password' && typeof ctx.body?.token === 'string') {
                const verification = await ctx.context.internalAdapter.findVerificationValue(
                    `reset-password:${ctx.body.token}`,
                )

                if (verification) {
                    await userAccess.cancelEmailChange(verification.value)
                }
            }
        }),
        after: createAuthMiddleware(async ctx => {
            // Změna hesla ruší rozpracovanou změnu e-mailu, stejně jako obnova hesla.
            if (ctx.path === '/change-password' && ctx.context.session) {
                await userAccess.cancelEmailChange(ctx.context.session.user.id)
            }
        }),
    },
    databaseHooks: {
        session: {
            create: {
                before: async session => {
                    const user = await db.query.users.findFirst({
                        columns: { deletedAt: true },
                        where: eq(users.id, session.userId),
                    })

                    if (user?.deletedAt) {
                        return false
                    }
                },
                after: async (session, ctx) => {
                    // Změna hesla zakládá novou session, přihlášení to ale není.
                    if (ctx?.path === '/change-password') {
                        return
                    }

                    await db
                        .update(users)
                        .set({ lastLoginAt: new Date() })
                        .where(eq(users.id, session.userId))
                },
            },
        },
    },
    trustedOrigins: [baseURL],
    advanced: {
        useSecureCookies: baseURL.startsWith('https'),
        database: {
            // ID generuje PostgreSQL (uuidv7() jako výchozí hodnota sloupce).
            generateId: false,
        },
    },
})

export type Session = typeof auth.$Infer.Session
