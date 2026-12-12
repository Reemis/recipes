'use client'

import { useAction } from 'next-safe-action/hooks'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { zodResolver } from '@hookform/resolvers/zod'
import type { users } from '@repo/data-access'

import { Form, InputField, SelectField } from '@/components/forms'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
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
import { UserAvatar } from '@/components/user-avatar'
import { updateUserAction } from '@/features/users/actions'
import { ROLE_OPTIONS, USER_STATUS_BADGE, USER_STATUS_LABELS } from '@/features/users/constants'
import { updateUserSchema, type UpdateUserData } from '@/features/users/schema'
import { ROLE_LABELS } from '@/lib/acl'

type UserEditDialogProps = {
    user: users.UserAdminListItem
    isCurrentUser: boolean
    open: boolean
    onOpenChange: (open: boolean) => void
}

export const UserEditDialog = ({
    user,
    isCurrentUser,
    open,
    onOpenChange,
}: UserEditDialogProps) => {
    const form = useForm<UpdateUserData>({
        resolver: zodResolver(updateUserSchema),
        defaultValues: { userId: user.id, name: user.name, role: user.role },
    })

    const { execute, isPending, result, reset } = useAction(updateUserAction, {
        onSuccess: () => {
            toast.success('Uživatel uložen')
            onOpenChange(false)
        },
    })

    const handleCancel = () => onOpenChange(false)

    // Až po doběhnutí animace zavření, jinak by se během ní obsah přepsal.
    const handleOpenChangeComplete = (isOpen: boolean) => {
        if (!isOpen) {
            form.reset({ userId: user.id, name: user.name, role: user.role })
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
                <DialogHeader className="flex-row items-center gap-3.5 pt-1">
                    <UserAvatar name={user.name} email={user.email} size="lg" />
                    <div className="flex min-w-0 flex-col gap-1">
                        <DialogTitle>
                            <span className="sr-only">Upravit uživatele </span>
                            {user.name}
                        </DialogTitle>
                        <DialogDescription className="truncate">{user.email}</DialogDescription>
                        <div className="mt-0.5 flex gap-1.5">
                            <Badge variant="secondary">{ROLE_LABELS[user.role]}</Badge>
                            <Badge variant={USER_STATUS_BADGE[user.status]}>
                                {USER_STATUS_LABELS[user.status]}
                            </Badge>
                        </div>
                    </div>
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
                        <InputField name="name" control={form.control} label="Jméno" />
                        <SelectField
                            name="role"
                            control={form.control}
                            label="Role"
                            options={ROLE_OPTIONS}
                            disabledReason={
                                isCurrentUser ? 'Vlastní roli změnit nemůžeš.' : undefined
                            }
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
                            {isPending ? 'Ukládání…' : 'Uložit změny'}
                        </Button>
                    </DialogFooter>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
