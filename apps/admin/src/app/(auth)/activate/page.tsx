import { AlertCircle, UserPlus } from 'lucide-react'
import type { Metadata } from 'next'

import { invitations, users } from '@repo/data-access'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { ActivateAccountForm } from '@/features/auth/components/activate-account-form'
import { AuthIcon } from '@/features/auth/components/auth-icon'
import { AuthLink } from '@/features/auth/components/auth-link'
import { urls } from '@/lib/urls'

export const metadata: Metadata = {
    title: 'Aktivace účtu',
}

const getInvalidReason = async (token: string | undefined) => {
    const invitation = token ? await invitations.getValidInvitationByToken(token) : null

    if (!invitation) {
        return 'Pozvánka neexistuje nebo vypršela. Požádejte o novou.'
    }

    if (await users.getUserByEmail(invitation.email)) {
        return 'Účet s tímto e-mailem už existuje. Přihlaste se.'
    }

    return null
}

export default async function ActivatePage({ searchParams }: PageProps<'/activate'>) {
    const { token } = await searchParams
    const validToken = typeof token === 'string' ? token : undefined
    const invalidReason = await getInvalidReason(validToken)

    return (
        <div className="flex flex-col items-center">
            <AuthIcon icon={UserPlus} />

            <h1 className="text-foreground text-2xl font-bold">Aktivace účtu</h1>
            <p className="text-muted-foreground mt-1.5 text-center text-sm">
                Nastavte si jméno a heslo do administrace receptů.
            </p>

            <div className="mt-8 w-full">
                {validToken && !invalidReason ? (
                    <ActivateAccountForm token={validToken} />
                ) : (
                    <div className="flex flex-col gap-5">
                        <Alert variant="destructive">
                            <AlertCircle />
                            <AlertDescription>{invalidReason}</AlertDescription>
                        </Alert>
                        <AuthLink href={urls.login()} className="text-center">
                            Přejít na přihlášení
                        </AuthLink>
                    </div>
                )}
            </div>
        </div>
    )
}
