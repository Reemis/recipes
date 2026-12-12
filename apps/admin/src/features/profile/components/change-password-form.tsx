'use client'

import { useAction } from 'next-safe-action/hooks'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { zodResolver } from '@hookform/resolvers/zod'

import { Form, InputField } from '@/components/forms'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { FieldGroup } from '@/components/ui/field'
import { changePasswordAction } from '@/features/profile/actions'
import { changePasswordSchema, type ChangePasswordData } from '@/features/profile/schema'

export const ChangePasswordForm = () => {
    const form = useForm<ChangePasswordData>({
        resolver: zodResolver(changePasswordSchema),
        defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
    })

    const { execute, isPending, result } = useAction(changePasswordAction, {
        onSuccess: () => {
            toast.success('Heslo změněno')
            form.reset()
        },
    })

    return (
        <Form onSubmit={form.handleSubmit(execute)} className="flex flex-col items-start gap-4">
            {result.serverError ? (
                <Alert variant="destructive">
                    <AlertDescription>{result.serverError}</AlertDescription>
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

            <Button type="submit" disabled={isPending}>
                {isPending ? 'Ukládání…' : 'Změnit heslo'}
            </Button>
        </Form>
    )
}
