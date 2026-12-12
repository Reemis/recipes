'use client'

import { useAction } from 'next-safe-action/hooks'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { zodResolver } from '@hookform/resolvers/zod'
import type { users } from '@repo/data-access'

import { Form, SelectField } from '@/components/forms'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { FieldGroup } from '@/components/ui/field'
import { updateInvitationRoleAction } from '@/features/users/actions'
import { ROLE_OPTIONS } from '@/features/users/constants'
import { updateInvitationRoleSchema, type UpdateInvitationRoleData } from '@/features/users/schema'

type InvitationRoleDialogProps = {
    invitationId: string
    email: string
    role: users.UserAdminListItem['role']
    open: boolean
    onOpenChange: (open: boolean) => void
}

export const InvitationRoleDialog = ({
    invitationId,
    email,
    role,
    open,
    onOpenChange,
}: InvitationRoleDialogProps) => {
    const form = useForm<UpdateInvitationRoleData>({
        resolver: zodResolver(updateInvitationRoleSchema),
        defaultValues: { invitationId, role },
    })

    const { execute, isPending, result, reset } = useAction(updateInvitationRoleAction, {
        onSuccess: () => {
            toast.success('Role pozvánky změněna')
            onOpenChange(false)
        },
    })

    const handleCancel = () => onOpenChange(false)

    // Až po doběhnutí animace zavření, jinak by se během ní obsah přepsal.
    const handleOpenChangeComplete = (isOpen: boolean) => {
        if (!isOpen) {
            form.reset({ invitationId, role })
            reset()
        }
    }

    return (
        <Dialog
            open={open}
            onOpenChange={onOpenChange}
            onOpenChangeComplete={handleOpenChangeComplete}
        >
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Změnit roli pozvánky</DialogTitle>
                    <DialogDescription>
                        {email} dostane novou roli při aktivaci účtu. Odkaz z odeslané pozvánky dál
                        platí.
                    </DialogDescription>
                </DialogHeader>

                <Form onSubmit={form.handleSubmit(execute)} className="flex flex-col gap-5">
                    {result.serverError ? (
                        <Alert variant="destructive">
                            <AlertDescription>{result.serverError}</AlertDescription>
                        </Alert>
                    ) : (
                        ''
                    )}

                    <FieldGroup className="gap-5">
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
                            size="sm"
                            variant="outline"
                            onClick={handleCancel}
                            disabled={isPending}
                        >
                            Zrušit
                        </Button>
                        <Button type="submit" size="sm" disabled={isPending}>
                            {isPending ? 'Ukládání…' : 'Uložit'}
                        </Button>
                    </DialogFooter>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
