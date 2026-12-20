import { db, eq, users } from '@repo/db'

import { auth } from '@/lib/auth/config'

const [email, password, ...nameParts] = process.argv.slice(2)
const name = nameParts.join(' ')

if (!email || !password || !name) {
    console.error('Použití: pnpm user:create <e-mail> <heslo> <jméno>')
    process.exit(1)
}

// Skript zakládá správce: další uživatele už pozve on v administraci. Existující účet jen povýší
// (např. po migraci, která všem dala roli ADMIN), heslo ani jméno nemění.
const existing = await db.query.users.findFirst({
    columns: { id: true },
    where: eq(users.email, email.toLowerCase()),
})

if (existing) {
    await db
        .update(users)
        .set({ role: 'SUPERADMIN', emailVerified: true })
        .where(eq(users.id, existing.id))
    console.log(`Uživatel ${email} už existuje, nastaven jako Superadmin.`)
    process.exit(0)
}

const { user } = await auth.api.signUpEmail({ body: { email, password, name } })

// Adresu zadává správce serveru, bez ověření by změna e-mailu nevyžadovala potvrzení ze současné.
await db.update(users).set({ role: 'SUPERADMIN', emailVerified: true }).where(eq(users.id, user.id))

console.log(`Uživatel ${user.email} založen jako Superadmin.`)
process.exit(0)
