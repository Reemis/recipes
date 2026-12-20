'use client'

import { useAction } from 'next-safe-action/hooks'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { zodResolver } from '@hookform/resolvers/zod'
import type { categories } from '@repo/data-access'

import { Form, FormSubmitButton, InputField, SelectField } from '@/components/forms'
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
import { saveCategoryAction } from '@/features/categories/actions'
import { saveCategorySchema, type SaveCategoryData } from '@/features/categories/schema'

type CategoryDialogProps = {
    open: boolean
    /** Výchozí hodnoty, `id` je `null` u nové kategorie. */
    values: SaveCategoryData
    tree: categories.CategoryWithChildren[]
    onOpenChange: (open: boolean) => void
}

export const CategoryDialog = ({ open, values, tree, onOpenChange }: CategoryDialogProps) => {
    const form = useForm<SaveCategoryData>({ resolver: zodResolver(saveCategorySchema), values })

    const { execute, isPending, result, reset } = useAction(saveCategoryAction, {
        onSuccess: ({ input }) => {
            toast.success(input.id ? 'Kategorie uložena' : 'Kategorie přidána')
            onOpenChange(false)
        },
    })

    const isNew = values.id === null
    const hasChildren = tree.some(
        category => category.id === values.id && category.children.length > 0,
    )
    const parents = tree.filter(category => category.id !== values.id)
    const parentOptions = [
        { value: '', label: 'Žádná (hlavní kategorie)' },
        ...parents.map(category => ({ value: category.id, label: category.name })),
    ]

    const getParentDisabledReason = () => {
        if (hasChildren) {
            return 'Kategorii s podkategoriemi nelze zařadit pod jinou.'
        }

        if (parents.length === 0) {
            return isNew
                ? 'Zakládáte první kategorii.'
                : 'Není k dispozici žádná jiná hlavní kategorie.'
        }

        return undefined
    }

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
                <DialogHeader>
                    <DialogTitle>{isNew ? 'Nová kategorie' : 'Upravit kategorii'}</DialogTitle>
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
                        <FieldGroup className="gap-5">
                            <InputField
                                name="name"
                                control={form.control}
                                label="Název"
                                autoComplete="off"
                            />
                            <SelectField
                                name="parentId"
                                control={form.control}
                                label="Nadřazená kategorie"
                                options={parentOptions}
                                disabledReason={getParentDisabledReason()}
                            />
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
