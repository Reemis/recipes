import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { APIError, createAuthMiddleware } from 'better-auth/api'

import { accounts, db, eq, rateLimits, sessions, users, verifications } from '@repo/db'
import { PasswordResetEmail, sendEmail } from '@repo/email'

import { env } from '@/env'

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

            if (ctx.path === '/update-user' && ctx.request) {
                throw new APIError('FORBIDDEN', {
                    message: 'Úprava profilu touto cestou není povolená',
                })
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
