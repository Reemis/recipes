'use client'

import { useAction } from 'next-safe-action/hooks'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { zodResolver } from '@hookform/resolvers/zod'
import type { users } from '@repo/data-access'

import { Form, FormSubmitButton, SelectField } from '@/components/forms'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody, DialogContent, DialogFooter } from '@/components/ui/dialog'
import { FieldGroup } from '@/components/ui/field'
import { updateInvitationRoleAction } from '@/features/users/actions'
import { ROLE_OPTIONS } from '@/features/users/constants'
import { updateInvitationRoleSchema, type UpdateInvitationRoleData } from '@/features/users/schema'

import { UserDialogHeader } from './user-dialog-header'

type InvitationRoleDialogProps = {
    invitationId: string
    invitation: users.UserAdminListItem
    open: boolean
    onOpenChange: (open: boolean) => void
}

export const InvitationRoleDialog = ({
    invitationId,
    invitation,
    open,
    onOpenChange,
}: InvitationRoleDialogProps) => {
    const form = useForm<UpdateInvitationRoleData>({
        resolver: zodResolver(updateInvitationRoleSchema),
        defaultValues: { invitationId, role: invitation.role },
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
            form.reset({ invitationId, role: invitation.role })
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
                <UserDialogHeader user={invitation} action="Změnit roli pozvánky" />

                <Form onSubmit={form.handleSubmit(execute)}>
                    <DialogBody>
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
                                label="Role po aktivaci"
                                options={ROLE_OPTIONS}
                                description="Odkaz z odeslané pozvánky dál platí."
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
                        <FormSubmitButton size="sm" isBusy={isPending} busyLabel="Ukládání…">
                            Uložit
                        </FormSubmitButton>
                    </DialogFooter>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
