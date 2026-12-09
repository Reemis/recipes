'use client'

import { Controller, type Control, type FieldPath, type FieldValues } from 'react-hook-form'

import { Checkbox } from '@/components/ui/checkbox'
import { Field, FieldLabel } from '@/components/ui/field'

type CheckboxFieldProps<TValues extends FieldValues> = {
    name: FieldPath<TValues>
    control: Control<TValues>
    label: string
}

export const CheckboxField = <TValues extends FieldValues>({
    name,
    control,
    label,
}: CheckboxFieldProps<TValues>) => (
    <Controller
        name={name}
        control={control}
        render={({ field }) => (
            <Field orientation="horizontal" className="w-auto">
                <Checkbox id={name} checked={!!field.value} onCheckedChange={field.onChange} />
                <FieldLabel htmlFor={name} className="font-normal">
                    {label}
                </FieldLabel>
            </Field>
        )}
    />
)
