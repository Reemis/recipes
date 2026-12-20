import { Alert, AlertDescription } from '@/components/ui/alert'

type EmailChangeNoticeProps = {
    /** `confirmed` po odkazu z e-mailu, `invalid` u zrušené nebo nahrazené žádosti. */
    status: string | undefined
    /** Kód chyby od better-auth (`TOKEN_EXPIRED`, `INVALID_TOKEN`…). */
    error: string | undefined
    pendingEmail: string | null
}

/**
 * Výsledek odkazu ze změny e-mailu. Oba odkazy (potvrzení i ověření) vedou na stejnou adresu,
 * krok se pozná podle toho, jestli změna ještě čeká.
 */
export const EmailChangeNotice = ({ status, error, pendingEmail }: EmailChangeNoticeProps) => {
    if (status === 'invalid' || (status === 'confirmed' && error)) {
        return (
            <Alert variant="destructive">
                <AlertDescription>
                    {error === 'TOKEN_EXPIRED'
                        ? 'Odkaz pro změnu e-mailu vypršel. Požádejte o změnu prosím znovu.'
                        : 'Odkaz pro změnu e-mailu už neplatí (změna byla zrušena nebo nahrazena novější). Požádejte o změnu prosím znovu.'}
                </AlertDescription>
            </Alert>
        )
    }

    if (status !== 'confirmed') {
        return ''
    }

    return pendingEmail ? (
        <Alert variant="info">
            <AlertDescription>
                Změnu jste potvrdili. Dokončete ji odkazem, který přišel na {pendingEmail}.
            </AlertDescription>
        </Alert>
    ) : (
        <Alert variant="success">
            <AlertDescription>E-mail změněn. Ostatní zařízení byla odhlášena.</AlertDescription>
        </Alert>
    )
}
