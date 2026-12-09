'use client'

import { useState } from 'react'

import { AlertCircle } from 'lucide-react'
import { useForm } from 'react-hook-form'

import { zodResolver } from '@hookform/resolvers/zod'

import { Form, InputField } from '@/components/forms'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { AuthLink } from '@/features/auth/components/auth-link'
import { resetPasswordSchema, type ResetPasswordFormData } from '@/features/auth/schema'
import { resetPassword } from '@/lib/auth/client'
import { urls } from '@/lib/urls'

export const ResetPasswordForm = ({ token }: { token: string }) => {
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)

    const form = useForm<ResetPasswordFormData>({
        resolver: zodResolver(resetPasswordSchema),
        defaultValues: { password: '', confirmPassword: '' },
    })

    const handleSubmit = async ({ password }: ResetPasswordFormData) => {
        setError('')
        setLoading(true)

        const { error } = await resetPassword({ newPassword: password, token })

        if (!error) {
            window.location.href = `${urls.login()}?reset=success`
            return
        }

        setLoading(false)
        setError(
            error.code === 'INVALID_TOKEN'
                ? 'Odkaz vypršel nebo už byl použitý. Požádejte prosím o nový.'
                : 'Heslo se nepodařilo změnit. Zkuste to prosím znovu.',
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
                name="password"
                control={form.control}
                label="Nové heslo"
                description="Alespoň 8 znaků."
                type="password"
                placeholder="••••••••"
                autoComplete="new-password"
            />

            <InputField
                name="confirmPassword"
                control={form.control}
                label="Potvrzení hesla"
                type="password"
                placeholder="••••••••"
                autoComplete="new-password"
            />

            <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Ukládání…' : 'Nastavit nové heslo'}
            </Button>

            <AuthLink href={urls.login()} className="text-center">
                Zpět na přihlášení
            </AuthLink>
        </Form>
    )
}
