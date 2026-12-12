import { ChefHat } from 'lucide-react'
import type { Metadata } from 'next'

import { AuthIcon } from '@/features/auth/components/auth-icon'
import { LoginForm } from '@/features/auth/components/login-form'
import { sanitizeRedirect } from '@/lib/safe-redirect'
import { urls } from '@/lib/urls'

export const metadata: Metadata = {
    title: 'Přihlášení',
}

type SearchParam = string | string[] | undefined

const getNotice = (reset: SearchParam, activated: SearchParam) => {
    if (reset === 'success') {
        return 'Heslo bylo změněno. Nyní se můžete přihlásit.'
    }

    if (activated === 'true') {
        return 'Účet je aktivní. Nyní se můžete přihlásit.'
    }

    return null
}

export default async function LoginPage({ searchParams }: PageProps<'/login'>) {
    const { callbackUrl, reset, activated } = await searchParams
    const safeCallbackUrl =
        sanitizeRedirect(typeof callbackUrl === 'string' ? callbackUrl : null) ?? urls.dashboard()

    return (
        <div className="flex flex-col items-center">
            <AuthIcon icon={ChefHat} />

            <h1 className="text-foreground text-2xl font-bold">Vítejte zpět</h1>
            <p className="text-muted-foreground mt-1.5 text-sm">
                Přihlaste se do administrace receptů.
            </p>

            <div className="mt-8 w-full">
                <LoginForm callbackUrl={safeCallbackUrl} notice={getNotice(reset, activated)} />
            </div>
        </div>
    )
}
