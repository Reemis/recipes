import { ChefHat } from 'lucide-react'
import type { Metadata } from 'next'

import { AuthIcon } from '@/features/auth/components/auth-icon'
import { LoginForm } from '@/features/auth/form/login-form'
import { sanitizeRedirect } from '@/lib/safe-redirect'
import { urls } from '@/lib/urls'

export const metadata: Metadata = {
    title: 'Přihlášení',
}

export default async function LoginPage({ searchParams }: PageProps<'/login'>) {
    const { callbackUrl, reset } = await searchParams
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
                <LoginForm callbackUrl={safeCallbackUrl} resetSuccess={reset === 'success'} />
            </div>
        </div>
    )
}
