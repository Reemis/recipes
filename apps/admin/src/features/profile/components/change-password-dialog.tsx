'use client'

import { useState } from 'react'

import { useAction } from 'next-safe-action/hooks'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { zodResolver } from '@hookform/resolvers/zod'

import { Form, FormSubmitButton, InputField } from '@/components/forms'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
    Dialog,
    DialogBody,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { verifyPasswordAction } from '@/features/profile/actions'
import {
    newPasswordSchema,
    verifyPasswordSchema,
    type NewPasswordData,
    type VerifyPasswordData,
} from '@/features/profile/schema'
import { changePassword } from '@/lib/auth/client'

type VerifyPasswordStepProps = {
    onVerified: (currentPassword: string) => void
    onCancel: () => void
}

const VerifyPasswordStep = ({ onVerified, onCancel }: VerifyPasswordStepProps) => {
    const form = useForm<VerifyPasswordData>({
        resolver: zodResolver(verifyPasswordSchema),
        defaultValues: { currentPassword: '' },
    })

    const { execute, isPending } = useAction(verifyPasswordAction, {
        onSuccess: ({ input }) => onVerified(input.currentPassword),
        onError: ({ error }) =>
            form.setError('currentPassword', {
                message: error.serverError ?? 'Heslo se nepodařilo ověřit. Zkuste to prosím znovu.',
            }),
    })

    return (
        <Form onSubmit={form.handleSubmit(execute)}>
            <DialogBody>
                <InputField
                    name="currentPassword"
                    control={form.control}
                    label="Současné heslo"
                    type="password"
                    autoComplete="current-password"
                />
            </DialogBody>
            <DialogFooter>
                <Button variant="outline" size="sm" onClick={onCancel}>
                    Zrušit
                </Button>
                <FormSubmitButton size="sm" isBusy={isPending} busyLabel="Ověřování…">
                    Pokračovat
                </FormSubmitButton>
            </DialogFooter>
        </Form>
    )
}

type NewPasswordStepProps = {
    currentPassword: string
    onChanged: () => void
    onCancel: () => void
}

/**
 * Změna hesla přes better-auth z prohlížeče (ne server akcí): platí rate limit a novou session
 * cookie nastaví přímo odpověď. Ostatní zařízení se odhlásí, rozpracovaná změna e-mailu se zruší.
 */
const NewPasswordStep = ({ currentPassword, onChanged, onCancel }: NewPasswordStepProps) => {
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)

    const form = useForm<NewPasswordData>({
        resolver: zodResolver(newPasswordSchema),
        defaultValues: { newPassword: '' },
    })

    const handleSubmit = async ({ newPassword }: NewPasswordData) => {
        setError('')
        setLoading(true)

        const { error } = await changePassword({
            currentPassword,
            newPassword,
            revokeOtherSessions: true,
        })

        setLoading(false)

        if (!error) {
            toast.success('Heslo změněno, ostatní zařízení jsou odhlášená')
            onChanged()

            return
        }

        setError(
            error.status === 429
                ? 'Příliš mnoho pokusů. Zkuste to prosím za minutu.'
                : 'Heslo se nepodařilo změnit. Zkuste to prosím znovu.',
        )
    }

    return (
        <Form onSubmit={form.handleSubmit(handleSubmit)}>
            <DialogBody>
                {error ? (
                    <Alert variant="destructive">
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                ) : (
                    ''
                )}
                <InputField
                    name="newPassword"
                    control={form.control}
                    label="Nové heslo"
                    description="Alespoň 8 znaků."
                    type="password"
                    autoComplete="new-password"
                    // Pole nahradí to z prvního kroku, bez zaostření by klávesnice skončila mimo formulář.
                    autoFocus
                />
            </DialogBody>
            <DialogFooter>
                <Button variant="outline" size="sm" onClick={onCancel}>
                    Zrušit
                </Button>
                <FormSubmitButton size="sm" isBusy={loading} busyLabel="Ukládání…">
                    Změnit heslo
                </FormSubmitButton>
            </DialogFooter>
        </Form>
    )
}

/** Změna hesla ve dvou krocích: ověření současného, pak nové. Překlep odhalí zobrazení hesla. */
export const ChangePasswordDialog = () => {
    const [open, setOpen] = useState(false)
    /** Ověřené současné heslo, `null` = první krok. */
    const [currentPassword, setCurrentPassword] = useState<string | null>(null)

    const handleOpen = () => setOpen(true)
    const handleClose = () => setOpen(false)

    // Zpět na první krok až po doběhnutí animace zavření.
    const handleOpenChangeComplete = (isOpen: boolean) => {
        if (!isOpen) {
            setCurrentPassword(null)
        }
    }

    return (
        <>
            <Button variant="outline" size="sm" onClick={handleOpen}>
                Změnit heslo
            </Button>

            <Dialog
                open={open}
                onOpenChange={setOpen}
                onOpenChangeComplete={handleOpenChangeComplete}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Změna hesla</DialogTitle>
                    </DialogHeader>
                    {currentPassword === null ? (
                        <VerifyPasswordStep
                            onVerified={setCurrentPassword}
                            onCancel={handleClose}
                        />
                    ) : (
                        <NewPasswordStep
                            currentPassword={currentPassword}
                            onChanged={handleClose}
                            onCancel={handleClose}
                        />
                    )}
                </DialogContent>
            </Dialog>
        </>
    )
}
