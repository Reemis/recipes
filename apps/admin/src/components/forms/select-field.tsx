'use client'

import { Controller, type Control, type FieldPath, type FieldValues } from 'react-hook-form'

import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'

export type SelectOption = {
    value: string
    label: string
}

type SelectFieldProps<TValues extends FieldValues> = {
    name: FieldPath<TValues>
    control: Control<TValues>
    label: string
    options: readonly SelectOption[]
    description?: string
    disabled?: boolean
}

export const SelectField = <TValues extends FieldValues>({
    name,
    control,
    label,
    options,
    description,
    disabled,
}: SelectFieldProps<TValues>) => (
    <Controller
        name={name}
        control={control}
        render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor={name}>{label}</FieldLabel>
                {/* `items` potřebuje SelectValue, aby v poli ukázal popisek, ne surovou hodnotu. */}
                <Select
                    items={options}
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={disabled}
                >
                    <SelectTrigger id={name} className="w-full" aria-invalid={fieldState.invalid}>
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        {options.map(option => (
                            <SelectItem key={option.value} value={option.value}>
                                {option.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                {description ? <FieldDescription>{description}</FieldDescription> : ''}
                {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : ''}
            </Field>
        )}
    />
)
