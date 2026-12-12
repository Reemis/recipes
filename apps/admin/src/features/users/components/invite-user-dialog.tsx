'use client'

import { useState, type ReactElement } from 'react'

import { useAction } from 'next-safe-action/hooks'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { zodResolver } from '@hookform/resolvers/zod'

import { Form, InputField, SelectField } from '@/components/forms'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
    Dialog,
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
            form.reset()
            setOpen(false)
        },
    })

    const handleOpenChange = (nextOpen: boolean) => {
        setOpen(nextOpen)
        reset()
    }

    const handleCancel = () => handleOpenChange(false)

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogTrigger render={trigger} />
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Pozvat uživatele</DialogTitle>
                    <DialogDescription>
                        Odešle e-mail s pozvánkou. Uživatel si po kliknutí na odkaz nastaví jméno a
                        heslo.
                    </DialogDescription>
                </DialogHeader>

                <Form onSubmit={form.handleSubmit(execute)} className="flex flex-col gap-4">
                    {result.serverError ? (
                        <Alert variant="destructive">
                            <AlertDescription>{result.serverError}</AlertDescription>
                        </Alert>
                    ) : (
                        ''
                    )}

                    <FieldGroup>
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

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={handleCancel}
                            disabled={isPending}
                        >
                            Zrušit
                        </Button>
                        <Button type="submit" disabled={isPending}>
                            {isPending ? 'Odesílání…' : 'Odeslat pozvánku'}
                        </Button>
                    </DialogFooter>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
