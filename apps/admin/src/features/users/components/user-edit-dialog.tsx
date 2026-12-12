'use client'

import { useAction } from 'next-safe-action/hooks'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { zodResolver } from '@hookform/resolvers/zod'
import type { users } from '@repo/data-access'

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
} from '@/components/ui/dialog'
import { FieldGroup } from '@/components/ui/field'
import { updateUserAction } from '@/features/users/actions'
import { ROLE_OPTIONS } from '@/features/users/constants'
import { updateUserSchema, type UpdateUserData } from '@/features/users/schema'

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

    const { execute, isPending, result } = useAction(updateUserAction, {
        onSuccess: () => {
            toast.success('Uživatel uložen')
            onOpenChange(false)
        },
    })

    const handleCancel = () => onOpenChange(false)

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Upravit uživatele</DialogTitle>
                    <DialogDescription>{user.email}</DialogDescription>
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
                        <InputField name="name" control={form.control} label="Jméno" />
                        <SelectField
                            name="role"
                            control={form.control}
                            label="Role"
                            options={ROLE_OPTIONS}
                            disabled={isCurrentUser}
                            description={isCurrentUser ? 'Vlastní roli změnit nemůžeš.' : undefined}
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
                            {isPending ? 'Ukládání…' : 'Uložit'}
                        </Button>
                    </DialogFooter>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
