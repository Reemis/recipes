'use client'

import { AlertCircle } from 'lucide-react'
import { useAction } from 'next-safe-action/hooks'
import { useForm } from 'react-hook-form'

import { zodResolver } from '@hookform/resolvers/zod'

import { Form, FormSubmitButton, InputField } from '@/components/forms'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { activateAccountAction } from '@/features/auth/actions'
import { activateAccountSchema, type ActivateAccountData } from '@/features/auth/schema'
import { urls } from '@/lib/urls'

export const ActivateAccountForm = ({ token }: { token: string }) => {
    const form = useForm<ActivateAccountData>({
        resolver: zodResolver(activateAccountSchema),
        defaultValues: { token, name: '', password: '', confirmPassword: '' },
    })

    const { execute, isPending, result } = useAction(activateAccountAction, {
        onSuccess: () => {
            window.location.href = `${urls.login()}?activated=true`
        },
    })

    return (
        <Form onSubmit={form.handleSubmit(execute)} className="flex flex-col gap-5">
            {result.serverError ? (
                <Alert variant="destructive">
                    <AlertCircle />
                    <AlertDescription>{result.serverError}</AlertDescription>
                </Alert>
            ) : (
                ''
            )}

            <InputField
                name="name"
                control={form.control}
                label="Jméno"
                placeholder="Jan Novák"
                autoComplete="name"
            />
            <InputField
                name="password"
                control={form.control}
                label="Heslo"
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

            <FormSubmitButton className="w-full" isBusy={isPending} busyLabel="Aktivace…">
                Aktivovat účet
            </FormSubmitButton>
        </Form>
    )
}
