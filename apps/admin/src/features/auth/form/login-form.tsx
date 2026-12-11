'use client'

import { useState } from 'react'

import { AlertCircle, CheckCircle2 } from 'lucide-react'
import { useForm } from 'react-hook-form'

import { zodResolver } from '@hookform/resolvers/zod'

import { CheckboxField, Form, InputField } from '@/components/forms'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { AuthLink } from '@/features/auth/components/auth-link'
import { loginSchema, type LoginFormData } from '@/features/auth/schema'
import { signIn } from '@/lib/auth/client'
import { urls } from '@/lib/urls'

type LoginFormProps = {
    callbackUrl: string
    resetSuccess: boolean
}

export const LoginForm = ({ callbackUrl, resetSuccess }: LoginFormProps) => {
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)

    const form = useForm<LoginFormData>({
        resolver: zodResolver(loginSchema),
        defaultValues: { email: '', password: '', rememberMe: false },
    })

    const handleSubmit = async (data: LoginFormData) => {
        setError('')
        setLoading(true)

        const { error } = await signIn.email(data)

        if (!error) {
            // Plné načtení, aby server komponenty dostaly novou session cookie.
            window.location.href = callbackUrl
            return
        }

        setLoading(false)

        if (error.status === 429) {
            setError('Příliš mnoho pokusů o přihlášení. Zkuste to prosím za minutu.')
        } else if (error.status === 0 || !error.status) {
            setError('Server je nedostupný. Zkuste to prosím znovu.')
        } else {
            setError('Nesprávný e-mail nebo heslo')
        }
    }

    return (
        <Form onSubmit={form.handleSubmit(handleSubmit)} className="flex flex-col gap-5">
            {resetSuccess && !error ? (
                <Alert variant="success">
                    <CheckCircle2 />
                    <AlertDescription>
                        Heslo bylo změněno. Nyní se můžete přihlásit.
                    </AlertDescription>
                </Alert>
            ) : (
                ''
            )}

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

            <InputField
                name="password"
                control={form.control}
                label="Heslo"
                type="password"
                placeholder="••••••••"
                autoComplete="current-password"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
                <CheckboxField
                    name="rememberMe"
                    control={form.control}
                    label="Zapamatovat přihlášení"
                />
                <AuthLink href={urls.forgotPassword()}>Zapomněli jste heslo?</AuthLink>
            </div>

            <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Přihlašování…' : 'Přihlásit se'}
            </Button>
        </Form>
    )
}
