'use client'

import { useAction } from 'next-safe-action/hooks'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { zodResolver } from '@hookform/resolvers/zod'

import { CheckboxField, Form, FormSubmitButton, InputField, SelectField } from '@/components/forms'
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
import { saveFoodAction } from '@/features/foods/actions'
import { FOOD_GROUP_OPTIONS } from '@/features/foods/constants'
import { saveFoodSchema, type SaveFoodData } from '@/features/foods/schema'

type FoodDialogProps = {
    open: boolean
    /** Výchozí hodnoty, `id` je `null` u nové suroviny. */
    values: SaveFoodData
    onOpenChange: (open: boolean) => void
}

export const FoodDialog = ({ open, values, onOpenChange }: FoodDialogProps) => {
    const form = useForm<SaveFoodData>({ resolver: zodResolver(saveFoodSchema), values })

    const { execute, isPending, result, reset } = useAction(saveFoodAction, {
        onSuccess: ({ input }) => {
            toast.success(input.id ? 'Surovina uložena' : 'Surovina přidána')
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
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{isNew ? 'Nová surovina' : 'Upravit surovinu'}</DialogTitle>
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
                                name="group"
                                control={form.control}
                                label="Skupina"
                                options={FOOD_GROUP_OPTIONS}
                            />
                            <CheckboxField
                                name="isStaple"
                                control={form.control}
                                label="Obvykle doma (v nákupním seznamu zvlášť)"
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
