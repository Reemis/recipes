'use client'

import { useState } from 'react'

import { AlertCircle, CheckCircle2 } from 'lucide-react'
import { useForm } from 'react-hook-form'

import { zodResolver } from '@hookform/resolvers/zod'

import { Form, FormSubmitButton, InputField } from '@/components/forms'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { AuthLink } from '@/features/auth/components/auth-link'
import { forgotPasswordSchema, type ForgotPasswordFormData } from '@/features/auth/schema'
import { requestPasswordReset } from '@/lib/auth/client'
import { urls } from '@/lib/urls'

type Status = 'idle' | 'sending' | 'sent'

export const ForgotPasswordForm = () => {
    const [status, setStatus] = useState<Status>('idle')
    const [error, setError] = useState('')

    const form = useForm<ForgotPasswordFormData>({
        resolver: zodResolver(forgotPasswordSchema),
        defaultValues: { email: '' },
    })

    const handleSubmit = async ({ email }: ForgotPasswordFormData) => {
        setError('')
        setStatus('sending')

        const { error } = await requestPasswordReset({ email, redirectTo: urls.resetPassword() })

        if (!error) {
            setStatus('sent')
            return
        }

        setStatus('idle')
        setError(
            error.status === 429
                ? 'Příliš mnoho žádostí. Zkuste to prosím za minutu.'
                : 'Odkaz se nepodařilo odeslat. Zkuste to prosím znovu.',
        )
    }

    if (status === 'sent') {
        return (
            <div className="flex flex-col gap-5">
                <Alert variant="success">
                    <CheckCircle2 />
                    <AlertDescription>
                        Pokud účet s tímto e-mailem existuje, poslali jsme na něj odkaz pro
                        nastavení nového hesla.
                    </AlertDescription>
                </Alert>
                <AuthLink href={urls.login()} className="text-center">
                    Zpět na přihlášení
                </AuthLink>
            </div>
        )
    }

    return (
        <Form onSubmit={form.handleSubmit(handleSubmit)} className="flex flex-col gap-5">
            {error ? (
                <Alert variant="destructive">
                    <AlertCircle />
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            ) : (
                ''
            )}

            <InputField
                name="email"
                control={form.control}
                label="E-mail"
                type="email"
                placeholder="vas@email.cz"
                autoComplete="email"
            />

            <FormSubmitButton
                className="w-full"
                isBusy={status === 'sending'}
                busyLabel="Odesílání…"
            >
                Poslat odkaz
            </FormSubmitButton>

            <AuthLink href={urls.login()} className="text-center">
                Zpět na přihlášení
            </AuthLink>
        </Form>
    )
}
