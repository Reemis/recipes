'use client'

import { useState } from 'react'

import { Lock, Pencil } from 'lucide-react'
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
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { FieldGroup } from '@/components/ui/field'
import { cancelEmailChangeAction, requestEmailChangeAction } from '@/features/profile/actions'
import { changeEmailSchema, type ChangeEmailData } from '@/features/profile/schema'

type EmailFieldProps = {
    email: string
    /** Nová adresa, která čeká na potvrzení a ověření. */
    pendingEmail: string | null
}

const EMPTY: ChangeEmailData = { newEmail: '', password: '' }

/** E-mail k přihlášení: jen ke čtení, změna přes dialog s heslem a potvrzením z obou adres. */
export const EmailField = ({ email, pendingEmail }: EmailFieldProps) => {
    const [open, setOpen] = useState(false)
    const [sentTo, setSentTo] = useState<string | null>(null)

    const form = useForm<ChangeEmailData>({
        resolver: zodResolver(changeEmailSchema),
        defaultValues: EMPTY,
    })

    const request = useAction(requestEmailChangeAction, {
        onSuccess: ({ data }) => setSentTo(data?.currentEmail ?? email),
        onError: ({ error }) => {
            form.setValue('password', '')
            toast.error(error.serverError ?? 'Změnu e-mailu se nepodařilo zahájit')
        },
    })

    const cancel = useAction(cancelEmailChangeAction, {
        onSuccess: () => toast.success('Změna e-mailu zrušena'),
        onError: () => toast.error('Změnu se nepodařilo zrušit'),
    })

    const handleOpen = () => setOpen(true)
    const handleCancelChange = () => cancel.execute()
    const handleClose = () => setOpen(false)

    // Formulář a výsledek až po doběhnutí animace zavření.
    const handleOpenChangeComplete = (isOpen: boolean) => {
        if (!isOpen) {
            form.reset(EMPTY)
            setSentTo(null)
        }
    }

    return (
        <div className="flex flex-col gap-2">
            <span className="text-sm leading-snug font-medium">E-mail</span>
            <div className="flex h-9 min-w-0 items-center gap-2 rounded-md border border-input bg-muted/60 pr-1 pl-2.5 text-sm text-muted-foreground dark:bg-input/50">
                <Lock className="size-3.5 shrink-0" aria-hidden />
                <span className="min-w-0 flex-1 truncate">{email}</span>
                <Button
                    variant="ghost"
                    size="icon-xs"
                    onClick={handleOpen}
                    aria-label="Změnit e-mail"
                    title="Změnit e-mail"
                >
                    <Pencil />
                </Button>
            </div>
            {pendingEmail ? (
                <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
                    Čeká na potvrzení: {pendingEmail}
                    <Button
                        variant="link"
                        size="sm"
                        className="h-auto p-0"
                        onClick={handleCancelChange}
                        disabled={cancel.isPending}
                    >
                        Zrušit změnu
                    </Button>
                </p>
            ) : (
                ''
            )}

            <Dialog
                open={open}
                onOpenChange={setOpen}
                onOpenChangeComplete={handleOpenChangeComplete}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Změna e-mailu</DialogTitle>
                    </DialogHeader>

                    {sentTo ? (
                        <>
                            <DialogBody>
                                <Alert variant="success">
                                    <AlertDescription>
                                        Na {sentTo} jsme poslali odkaz k potvrzení změny. Po
                                        potvrzení přijde na novou adresu odkaz k jejímu ověření.
                                        Odkazy platí 30 minut.
                                    </AlertDescription>
                                </Alert>
                            </DialogBody>
                            <DialogFooter>
                                <Button size="sm" onClick={handleClose}>
                                    Rozumím
                                </Button>
                            </DialogFooter>
                        </>
                    ) : (
                        <Form onSubmit={form.handleSubmit(request.execute)}>
                            <DialogBody>
                                <DialogDescription>
                                    Změnu potvrdíte odkazem ze současného e-mailu a pak ověříte
                                    novou adresu. Do té doby se přihlašujete současnou.
                                </DialogDescription>
                                <FieldGroup>
                                    <InputField
                                        name="newEmail"
                                        control={form.control}
                                        label="Nový e-mail"
                                        type="email"
                                        autoComplete="email"
                                    />
                                    <InputField
                                        name="password"
                                        control={form.control}
                                        label="Současné heslo"
                                        type="password"
                                        autoComplete="current-password"
                                    />
                                </FieldGroup>
                            </DialogBody>
                            <DialogFooter>
                                <Button variant="outline" size="sm" onClick={handleClose}>
                                    Zrušit
                                </Button>
                                <FormSubmitButton
                                    size="sm"
                                    isBusy={request.isPending}
                                    busyLabel="Odesílání…"
                                >
                                    Poslat potvrzení
                                </FormSubmitButton>
                            </DialogFooter>
                        </Form>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    )
}
