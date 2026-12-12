'use client'

import { useState } from 'react'

import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { zodResolver } from '@hookform/resolvers/zod'

import { Form, InputField } from '@/components/forms'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { FieldGroup } from '@/components/ui/field'
import { changePasswordSchema, type ChangePasswordData } from '@/features/profile/schema'
import { changePassword } from '@/lib/auth/client'

/**
 * Změna hesla přes better-auth z prohlížeče (ne server akcí): platí rate limit a novou session
 * cookie nastaví přímo odpověď. Ostatní zařízení se odhlásí.
 */
export const ChangePasswordForm = () => {
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)

    const form = useForm<ChangePasswordData>({
        resolver: zodResolver(changePasswordSchema),
        defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
    })

    const handleSubmit = async (data: ChangePasswordData) => {
        setError('')
        setLoading(true)

        const { error } = await changePassword({
            currentPassword: data.currentPassword,
            newPassword: data.newPassword,
            revokeOtherSessions: true,
        })

        setLoading(false)

        if (!error) {
            toast.success('Heslo změněno, ostatní zařízení jsou odhlášená')
            form.reset()
            return
        }

        if (error.code === 'INVALID_PASSWORD') {
            setError('Současné heslo není správné')
        } else if (error.status === 429) {
            setError('Příliš mnoho pokusů. Zkuste to prosím za minutu.')
        } else {
            setError('Heslo se nepodařilo změnit. Zkuste to prosím znovu.')
        }
    }

    return (
        <Form
            onSubmit={form.handleSubmit(handleSubmit)}
            className="flex flex-col items-start gap-4"
        >
            {error ? (
                <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            ) : (
                ''
            )}

            <FieldGroup className="max-w-sm">
                <InputField
                    name="currentPassword"
                    control={form.control}
                    label="Současné heslo"
                    type="password"
                    autoComplete="current-password"
                />
                <InputField
                    name="newPassword"
                    control={form.control}
                    label="Nové heslo"
                    description="Alespoň 8 znaků."
                    type="password"
                    autoComplete="new-password"
                />
                <InputField
                    name="confirmPassword"
                    control={form.control}
                    label="Potvrzení hesla"
                    type="password"
                    autoComplete="new-password"
                />
            </FieldGroup>

            <Button type="submit" disabled={loading}>
                {loading ? 'Ukládání…' : 'Změnit heslo'}
            </Button>
        </Form>
    )
}
