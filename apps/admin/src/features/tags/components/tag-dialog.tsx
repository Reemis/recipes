'use client'

import { useAction } from 'next-safe-action/hooks'
import { useForm, useWatch } from 'react-hook-form'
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
import { FieldGroup } from '@/components/ui/field'
import { saveTagAction } from '@/features/tags/actions'
import { saveTagSchema, type SaveTagData } from '@/features/tags/schema'

import { TagBadge } from './tag-badge'
import { TagColorField } from './tag-color-field'

type TagDialogProps = {
    open: boolean
    /** Výchozí hodnoty, `id` je `null` u nového štítku. */
    values: SaveTagData
    onOpenChange: (open: boolean) => void
}

export const TagDialog = ({ open, values, onOpenChange }: TagDialogProps) => {
    const form = useForm<SaveTagData>({ resolver: zodResolver(saveTagSchema), values })
    const [name, color] = useWatch({ control: form.control, name: ['name', 'color'] })

    const { execute, isPending, result, reset } = useAction(saveTagAction, {
        onSuccess: ({ input }) => {
            toast.success(input.id ? 'Štítek uložen' : 'Štítek přidán')
            onOpenChange(false)
        },
    })

    const isNew = values.id === null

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
            <DialogContent className="grid-cols-[minmax(0,1fr)]">
                <DialogHeader>
                    <DialogTitle>{isNew ? 'Nový štítek' : 'Upravit štítek'}</DialogTitle>
                </DialogHeader>
                <Form onSubmit={form.handleSubmit(execute)}>
                    <DialogBody>
                        {result.serverError ? (
                            <Alert variant="destructive">
                                <AlertDescription>{result.serverError}</AlertDescription>
                            </Alert>
                        ) : (
                            ''
                        )}
                        <div
                            className="flex h-20 items-center justify-center rounded-md border dot-grid px-4"
                            aria-hidden
                        >
                            <div className="flex max-w-full min-w-0 rounded-full bg-popover">
                                <TagBadge
                                    name={name.trim() || 'Náhled'}
                                    color={color}
                                    className="h-7 px-3 text-sm"
                                />
                            </div>
                        </div>
                        <FieldGroup className="gap-5">
                            <InputField
                                name="name"
                                control={form.control}
                                label="Název"
                                autoComplete="off"
                            />
                            <TagColorField control={form.control} />
                        </FieldGroup>
                    </DialogBody>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleCancel}
                            disabled={isPending}
                        >
                            Zrušit
                        </Button>
                        <FormSubmitButton size="sm" isBusy={isPending} busyLabel="Ukládání…">
                            {isNew ? 'Přidat' : 'Uložit'}
                        </FormSubmitButton>
                    </DialogFooter>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
