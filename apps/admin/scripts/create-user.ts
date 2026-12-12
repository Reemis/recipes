import { db, eq, users } from '@repo/db'

import { auth } from '@/lib/auth/config'

const [email, password, ...nameParts] = process.argv.slice(2)
const name = nameParts.join(' ')

if (!email || !password || !name) {
    console.error('Použití: pnpm user:create <e-mail> <heslo> <jméno>')
    process.exit(1)
}

const { user } = await auth.api.signUpEmail({ body: { email, password, name } })

// Skript zakládá správce: další uživatele už pozve on v administraci.
await db.update(users).set({ role: 'SUPERADMIN' }).where(eq(users.id, user.id))

console.log(`Uživatel ${user.email} založen jako Superadmin.`)
process.exit(0)
