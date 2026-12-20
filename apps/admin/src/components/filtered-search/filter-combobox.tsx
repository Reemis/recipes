'use client'

import {
    Fragment,
    useEffect,
    useId,
    useRef,
    useState,
    type ChangeEvent,
    type KeyboardEvent,
    type Ref,
} from 'react'

import { Check } from 'lucide-react'

import type { FilterIcon } from '@/lib/filters'
import { cn } from '@/lib/utils'

import { FilterPopup } from './filter-popup'

export type ComboboxItem = {
    value: string
    label: string
    icon?: FilterIcon
    group?: string
}

type FilterComboboxProps = {
    ref?: Ref<HTMLInputElement>
    label: string
    placeholder?: string
    query: string
    items: readonly ComboboxItem[]
    selectedValues?: readonly string[]
    isOpen?: boolean
    isMultiple?: boolean
    autoFocus?: boolean
    disabled?: boolean
    /** Text místo nabídky, když není co nabídnout. */
    emptyText?: string
    className?: string
    onQueryChange: (query: string) => void
    onSelect: (value: string) => void
    onEscape: () => void
    /** `true` = klávesu obsloužil volající. */
    onTab?: () => boolean
    onEmptyBackspace?: () => void
    onFocus?: () => void
}

/** Pole s nabídkou: šipky, Enter, Escape. Fokus zůstává v poli. */
export const FilterCombobox = ({
    ref,
    label,
    placeholder,
    query,
    items,
    selectedValues = [],
    isOpen = true,
    isMultiple = false,
    autoFocus = false,
    disabled = false,
    emptyText,
    className,
    onQueryChange,
    onSelect,
    onEscape,
    onTab,
    onEmptyBackspace,
    onFocus,
}: FilterComboboxProps) => {
    const id = useId()
    const anchorRef = useRef<HTMLSpanElement>(null)
    const [highlighted, setHighlighted] = useState(0)

    // Nabídka se mohla mezitím zkrátit.
    const activeIndex = Math.min(highlighted, items.length - 1)
    const activeItem = isOpen ? items[activeIndex] : undefined
    const activeId = activeItem ? `${id}-${activeIndex}` : undefined

    useEffect(() => {
        if (activeId) {
            document.getElementById(activeId)?.scrollIntoView({ block: 'nearest' })
        }
    }, [activeId])

    const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
        setHighlighted(0)
        onQueryChange(event.target.value)
    }

    const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        switch (event.key) {
            case 'ArrowDown':
            case 'ArrowUp': {
                const step = event.key === 'ArrowDown' ? 1 : items.length - 1

                event.preventDefault()
                setHighlighted(items.length > 0 ? (activeIndex + step) % items.length : 0)
                break
            }
            case 'Enter':
                event.preventDefault()

                if (activeItem) {
                    onSelect(activeItem.value)
                }
                break
            case 'Escape':
                event.preventDefault()
                onEscape()
                break
            case 'Tab':
                if (!event.shiftKey && onTab?.()) {
                    event.preventDefault()
                }
                break
            case 'Backspace':
                if (query === '' && onEmptyBackspace) {
                    event.preventDefault()
                    onEmptyBackspace()
                }
                break
        }
    }

    return (
        <span ref={anchorRef} className="flex min-w-0 flex-1">
            <input
                ref={ref}
                type="text"
                role="combobox"
                aria-label={label}
                aria-expanded={isOpen && items.length > 0}
                aria-controls={`${id}-list`}
                aria-activedescendant={activeId}
                aria-autocomplete="list"
                autoComplete="off"
                autoFocus={autoFocus}
                disabled={disabled}
                placeholder={placeholder}
                value={query}
                onChange={handleChange}
                onKeyDown={handleKeyDown}
                onFocus={onFocus}
                className={cn(
                    'min-w-0 bg-transparent text-base outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed md:text-sm',
                    className,
                )}
            />
            {isOpen && (items.length > 0 || emptyText) ? (
                <FilterPopup anchor={anchorRef}>
                    {items.length > 0 ? (
                        <div
                            id={`${id}-list`}
                            role="listbox"
                            aria-label={label}
                            aria-multiselectable={isMultiple}
                            className="max-h-64 overflow-y-auto"
                        >
                            {items.map((item, index) => {
                                const Icon = item.icon
                                const isSelected = selectedValues.includes(item.value)
                                const isNewGroup =
                                    item.group && item.group !== items[index - 1]?.group

                                const handleClick = () => onSelect(item.value)
                                const handleMouseMove = () => setHighlighted(index)

                                return (
                                    <Fragment key={item.value}>
                                        {isNewGroup ? (
                                            <div
                                                className="px-2 pt-2 pb-1 text-xs font-medium text-muted-foreground"
                                                aria-hidden
                                            >
                                                {item.group}
                                            </div>
                                        ) : (
                                            ''
                                        )}
                                        <div
                                            id={`${id}-${index}`}
                                            role="option"
                                            aria-selected={isSelected}
                                            data-active={index === activeIndex || undefined}
                                            onClick={handleClick}
                                            onMouseMove={handleMouseMove}
                                            className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 data-active:bg-accent data-active:text-accent-foreground"
                                        >
                                            {Icon ? (
                                                <Icon className="size-4 shrink-0 text-muted-foreground" />
                                            ) : (
                                                ''
                                            )}
                                            <span className="min-w-0 flex-1">{item.label}</span>
                                            {isSelected ? (
                                                <Check className="size-4 shrink-0" aria-hidden />
                                            ) : (
                                                ''
                                            )}
                                        </div>
                                    </Fragment>
                                )
                            })}
                        </div>
                    ) : (
                        <p className="px-2 py-1.5 text-muted-foreground">{emptyText}</p>
                    )}
                </FilterPopup>
            ) : (
                ''
            )}
        </span>
    )
}
