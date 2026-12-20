'use client'

import { useState, type ReactElement } from 'react'

import { useAction } from 'next-safe-action/hooks'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { zodResolver } from '@hookform/resolvers/zod'

import { Form, FormSubmitButton, InputField, SelectField } from '@/components/forms'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
    Dialog,
    DialogBody,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog'
import { FieldGroup } from '@/components/ui/field'
import { createInvitationAction } from '@/features/users/actions'
import { ROLE_OPTIONS } from '@/features/users/constants'
import { createInvitationSchema, type CreateInvitationData } from '@/features/users/schema'

export const InviteUserDialog = ({ trigger }: { trigger: ReactElement }) => {
    const [open, setOpen] = useState(false)

    const form = useForm<CreateInvitationData>({
        resolver: zodResolver(createInvitationSchema),
        defaultValues: { email: '', role: 'ADMIN' },
    })

    const { execute, isPending, result, reset } = useAction(createInvitationAction, {
        onSuccess: () => {
            toast.success('Pozvánka odeslána')
            setOpen(false)
        },
    })

    const handleCancel = () => setOpen(false)

    // Až po doběhnutí animace zavření, jinak by se během ní obsah přepsal.
    const handleOpenChangeComplete = (isOpen: boolean) => {
        if (!isOpen) {
            form.reset()
            reset()
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen} onOpenChangeComplete={handleOpenChangeComplete}>
            <DialogTrigger render={trigger} />
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Pozvat uživatele</DialogTitle>
                </DialogHeader>

                <Form onSubmit={form.handleSubmit(execute)}>
                    <DialogBody>
                        <DialogDescription>
                            Odešle e-mail s pozvánkou. Uživatel si po kliknutí na odkaz nastaví
                            jméno a heslo.
                        </DialogDescription>
                        {result.serverError ? (
                            <Alert variant="destructive">
                                <AlertDescription>{result.serverError}</AlertDescription>
                            </Alert>
                        ) : (
                            ''
                        )}

                        <FieldGroup className="gap-5">
                            <InputField
                                name="email"
                                control={form.control}
                                label="E-mail"
                                type="email"
                                placeholder="jan.novak@example.com"
                            />
                            <SelectField
                                name="role"
                                control={form.control}
                                label="Role"
                                options={ROLE_OPTIONS}
                            />
                        </FieldGroup>
                    </DialogBody>
                    <DialogFooter>
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={handleCancel}
                            disabled={isPending}
                        >
                            Zrušit
                        </Button>
                        <FormSubmitButton size="sm" isBusy={isPending} busyLabel="Odesílání…">
                            Odeslat pozvánku
                        </FormSubmitButton>
                    </DialogFooter>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
