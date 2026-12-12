'use client'

import { useState, type ComponentProps } from 'react'

import { Eye, EyeOff } from 'lucide-react'
import { Controller, type Control, type FieldPath, type FieldValues } from 'react-hook-form'

import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

type InputFieldProps<TValues extends FieldValues> = Omit<ComponentProps<'input'>, 'name'> & {
    name: FieldPath<TValues>
    control: Control<TValues>
    label: string
    description?: string
}

export const InputField = <TValues extends FieldValues>({
    name,
    control,
    label,
    description,
    type,
    className,
    ...inputProps
}: InputFieldProps<TValues>) => {
    const [showPassword, setShowPassword] = useState(false)
    const isPassword = type === 'password'
    const descriptionId = `${name}-description`

    return (
        <Controller
            name={name}
            control={control}
            render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid} className="gap-2">
                    <FieldLabel htmlFor={name}>{label}</FieldLabel>
                    <div className="relative">
                        <Input
                            {...inputProps}
                            {...field}
                            value={field.value ?? ''}
                            id={name}
                            type={isPassword && showPassword ? 'text' : type}
                            className={cn(isPassword && 'pr-10', className)}
                            aria-invalid={fieldState.invalid}
                            aria-describedby={description ? descriptionId : undefined}
                        />
                        {isPassword ? (
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="text-muted-foreground hover:text-foreground absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer transition-colors"
                                aria-label={showPassword ? 'Skrýt heslo' : 'Zobrazit heslo'}
                                aria-pressed={showPassword}
                            >
                                {showPassword ? (
                                    <EyeOff className="size-4" />
                                ) : (
                                    <Eye className="size-4" />
                                )}
                            </button>
                        ) : (
                            ''
                        )}
                    </div>
                    {description ? (
                        <FieldDescription id={descriptionId}>{description}</FieldDescription>
                    ) : (
                        ''
                    )}
                    {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : ''}
                </Field>
            )}
        />
    )
}
