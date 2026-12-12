import { AlertCircle, LockKeyhole } from 'lucide-react'
import type { Metadata } from 'next'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { AuthIcon } from '@/features/auth/components/auth-icon'
import { AuthLink } from '@/features/auth/components/auth-link'
import { ResetPasswordForm } from '@/features/auth/components/reset-password-form'
import { urls } from '@/lib/urls'

export const metadata: Metadata = {
    title: 'Nové heslo',
}

// Odkaz z e-mailu vede přes better-auth, který sem přesměruje s ?token=…, u neplatného tokenu s ?error=.
export default async function ResetPasswordPage({ searchParams }: PageProps<'/reset-password'>) {
    const { token } = await searchParams

    return (
        <div className="flex flex-col items-center">
            <AuthIcon icon={LockKeyhole} />

            <h1 className="text-foreground text-2xl font-bold">Nové heslo</h1>
            <p className="text-muted-foreground mt-1.5 text-sm">Zadejte své nové heslo.</p>

            <div className="mt-8 w-full">
                {typeof token === 'string' ? (
                    <ResetPasswordForm token={token} />
                ) : (
                    <div className="flex flex-col gap-5">
                        <Alert variant="destructive">
                            <AlertCircle />
                            <AlertDescription>
                                Odkaz vypršel nebo není platný. Požádejte prosím o nový.
                            </AlertDescription>
                        </Alert>
                        <AuthLink href={urls.forgotPassword()} className="text-center">
                            Požádat o nový odkaz
                        </AuthLink>
                    </div>
                )}
            </div>
        </div>
    )
}
