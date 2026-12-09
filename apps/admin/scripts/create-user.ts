import { auth } from '@/lib/auth/config'

const [email, password, ...nameParts] = process.argv.slice(2)
const name = nameParts.join(' ')

if (!email || !password || !name) {
    console.error('Použití: pnpm user:create <e-mail> <heslo> <jméno>')
    process.exit(1)
}

const { user } = await auth.api.signUpEmail({ body: { email, password, name } })

console.log(`Uživatel ${user.email} založen.`)
process.exit(0)
