'use client'

import { useState, type ChangeEvent, type KeyboardEvent, type RefObject } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { normalizeNumberInput, type TokenOption } from '@/lib/filters'

import { FilterPopup } from './filter-popup'

type RangeEditorProps = {
    anchor: RefObject<HTMLElement | null>
    type: 'number' | 'date'
    /** Jedna hodnota, nebo dvojice od a do. */
    isRange: boolean
    value: string | string[]
    /** Rychlá volba, jen u jedné hodnoty. */
    options?: readonly TokenOption[]
    onSubmit: (value: string | string[]) => void
    onCancel: () => void
}

const ERRORS = {
    number: 'Zadejte číslo, například 1500 nebo 12,5.',
    date: 'Zadejte datum.',
}

/** Zadání čísla nebo data s rychlou volbou. Prohozené meze srovná. */
export const RangeEditor = ({
    anchor,
    type,
    isRange,
    value,
    options = [],
    onSubmit,
    onCancel,
}: RangeEditorProps) => {
    const [initialFrom = '', initialTo = ''] = [value].flat()
    const isQuickValue = options.some(option => option.value === initialFrom)
    const toText = (text: string) => (type === 'number' ? text.replace('.', ',') : text)

    const [from, setFrom] = useState(isQuickValue ? '' : toText(initialFrom))
    const [to, setTo] = useState(toText(initialTo))
    const [hasError, setHasError] = useState(false)

    const handleFromChange = (event: ChangeEvent<HTMLInputElement>) => {
        setFrom(event.target.value)
        setHasError(false)
    }
    const handleToChange = (event: ChangeEvent<HTMLInputElement>) => {
        setTo(event.target.value)
        setHasError(false)
    }

    const handleSubmit = () => {
        const normalize = (text: string) =>
            type === 'number' ? normalizeNumberInput(text) : text || null
        const start = normalize(from)
        const end = normalize(to)

        if (start === null || (isRange && end === null)) {
            setHasError(true)

            return
        }

        if (!isRange || end === null) {
            onSubmit(start)

            return
        }

        const isOrdered = type === 'number' ? Number(start) <= Number(end) : start <= end

        onSubmit(isOrdered ? [start, end] : [end, start])
    }

    const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Enter') {
            event.preventDefault()
            handleSubmit()
        } else if (event.key === 'Escape') {
            event.preventDefault()
            onCancel()
        }
    }

    const inputProps = {
        type: type === 'number' ? 'text' : 'date',
        inputMode: type === 'number' ? ('decimal' as const) : undefined,
        'aria-invalid': hasError,
        onKeyDown: handleKeyDown,
        className: 'h-8 min-w-0',
    }

    return (
        <FilterPopup anchor={anchor} className={isRange ? 'w-80 p-2' : 'p-2'}>
            {!isRange && options.length > 0 ? (
                <div className="mb-2 flex flex-wrap gap-1">
                    {options.map(option => {
                        const handleClick = () => onSubmit(option.value)

                        return (
                            <Button
                                key={option.value}
                                variant="outline"
                                size="xs"
                                aria-pressed={option.value === initialFrom}
                                onClick={handleClick}
                            >
                                {option.title}
                            </Button>
                        )
                    })}
                </div>
            ) : (
                ''
            )}
            <div className="flex items-center gap-2">
                <Input
                    {...inputProps}
                    autoFocus
                    aria-label={isRange ? 'Od' : 'Hodnota'}
                    placeholder={isRange ? 'Od' : undefined}
                    value={from}
                    onChange={handleFromChange}
                />
                {isRange ? (
                    <Input
                        {...inputProps}
                        aria-label="Do"
                        placeholder="Do"
                        value={to}
                        onChange={handleToChange}
                    />
                ) : (
                    ''
                )}
                <Button size="sm" onClick={handleSubmit}>
                    Použít
                </Button>
            </div>
            {hasError ? (
                <p role="alert" className="mt-2 text-xs text-destructive">
                    {ERRORS[type]}
                </p>
            ) : (
                ''
            )}
        </FilterPopup>
    )
}
