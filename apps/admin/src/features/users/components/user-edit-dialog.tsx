'use client'

import { useAction } from 'next-safe-action/hooks'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { zodResolver } from '@hookform/resolvers/zod'
import type { users } from '@repo/data-access'

import { Form, FormSubmitButton, InputField, SelectField } from '@/components/forms'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody, DialogContent, DialogFooter } from '@/components/ui/dialog'
import { FieldGroup } from '@/components/ui/field'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { updateUserAction } from '@/features/users/actions'
import { ROLE_OPTIONS } from '@/features/users/constants'
import { updateUserSchema, type UpdateUserData } from '@/features/users/schema'

import { UserActivity } from './user-activity'
import { UserDialogHeader } from './user-dialog-header'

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
        // `values` místo `defaultValues`: po obnovení výpisu (jiná akce) převezme formulář aktuální data.
        values: { userId: user.id, name: user.name, role: user.role },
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
            form.reset()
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
                <UserDialogHeader user={user} action="Upravit uživatele" />

                <Tabs defaultValue="edit" className="gap-0 pt-2">
                    <TabsList variant="line" className="w-full justify-start border-b px-3">
                        <TabsTrigger value="edit" className="flex-none">
                            Úpravy
                        </TabsTrigger>
                        <TabsTrigger value="activity" className="flex-none">
                            Aktivita
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="edit">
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
                                    <InputField name="name" control={form.control} label="Jméno" />
                                    <SelectField
                                        name="role"
                                        control={form.control}
                                        label="Role"
                                        options={ROLE_OPTIONS}
                                        disabledReason={
                                            isCurrentUser ? 'Vlastní roli nelze změnit.' : undefined
                                        }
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
                                <FormSubmitButton
                                    size="sm"
                                    isBusy={isPending}
                                    busyLabel="Ukládání…"
                                >
                                    Uložit změny
                                </FormSubmitButton>
                            </DialogFooter>
                        </Form>
                    </TabsContent>

                    <TabsContent value="activity">
                        <DialogBody>
                            <UserActivity user={user} />
                        </DialogBody>
                    </TabsContent>
                </Tabs>
            </DialogContent>
        </Dialog>
    )
}
