import { KeyRound } from 'lucide-react'
import type { Metadata } from 'next'

import { AuthIcon } from '@/features/auth/components/auth-icon'
import { ForgotPasswordForm } from '@/features/auth/components/forgot-password-form'

export const metadata: Metadata = {
    title: 'Zapomenuté heslo',
}

export default function ForgotPasswordPage() {
    return (
        <div className="flex flex-col items-center">
            <AuthIcon icon={KeyRound} />

            <h1 className="text-foreground text-2xl font-bold">Zapomenuté heslo</h1>
            <p className="text-muted-foreground mt-1.5 text-center text-sm">
                Zadejte svůj e-mail a pošleme vám odkaz pro nastavení nového hesla.
            </p>

            <div className="mt-8 w-full">
                <ForgotPasswordForm />
            </div>
        </div>
    )
}
