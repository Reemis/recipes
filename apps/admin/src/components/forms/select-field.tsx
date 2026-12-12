'use client'

import { Lock } from 'lucide-react'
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
    /** Pole je zamčené a pod ním je zámek s důvodem. */
    disabledReason?: string
}

export const SelectField = <TValues extends FieldValues>({
    name,
    control,
    label,
    options,
    description,
    disabledReason,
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
                    disabled={Boolean(disabledReason)}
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
                {disabledReason ? (
                    <FieldDescription className="flex items-center gap-1.5 text-xs">
                        <Lock className="size-3.5 shrink-0" aria-hidden />
                        {disabledReason}
                    </FieldDescription>
                ) : (
                    ''
                )}
                {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : ''}
            </Field>
        )}
    />
)
