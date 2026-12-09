import { SignOutButton } from '@/features/auth/components/sign-out-button'
import { requireSession } from '@/lib/auth/session'

export default async function DashboardPage() {
    const { user } = await requireSession()

    return (
        <main className="flex min-h-screen flex-col items-center justify-center gap-4">
            <h1 className="text-2xl font-semibold">Vítejte, {user.name}</h1>
            <SignOutButton />
        </main>
    )
}
