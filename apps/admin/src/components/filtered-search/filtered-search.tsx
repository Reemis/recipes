'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'

import { LoaderCircle, Search, X } from 'lucide-react'

import {
    createToken,
    filterByLabel,
    getAvailableTokenTypes,
    isTokenComplete,
    type Token,
    type TokenConfig,
} from '@/lib/filters'
import { cn } from '@/lib/utils'

import { FilteredSearchContext, type TokenEditing } from './context'
import { FilterCombobox, type ComboboxItem } from './filter-combobox'
import { isInFilterPopup } from './filter-popup'
import { FilterToken } from './filter-token'

type FilteredSearchProps = {
    configs: readonly TokenConfig[]
    tokens: Token[]
    placeholder?: string
    isLoading?: boolean
    onChange: (tokens: Token[]) => void
}

/** Hledání a filtry v jednom poli. Filtr se skládá z typu, podmínky a hodnoty. */
export const FilteredSearch = ({
    configs,
    tokens,
    placeholder = 'Hledat nebo filtrovat',
    isLoading = false,
    onChange,
}: FilteredSearchProps) => {
    const [editing, setEditing] = useState<TokenEditing>(null)
    const [query, setQuery] = useState('')
    const [isOpen, setIsOpen] = useState(false)
    const [focusRequest, setFocusRequest] = useState(0)
    const containerRef = useRef<HTMLDivElement>(null)
    const inputRef = useRef<HTMLInputElement>(null)

    const hasIncompleteToken = tokens.some(token => !isTokenComplete(token))
    const text = query.trim()

    const availableTypes = getAvailableTokenTypes(configs, tokens)
    const termConfig = availableTypes.find(config => config.type === 'term')
    const typeItems = filterByLabel(
        availableTypes.filter(config => config.type !== 'term'),
        query,
        config => config.title,
    ).map(({ type, title, icon }) => ({ value: type, label: title, icon }))
    const termItems: ComboboxItem[] = termConfig
        ? [
              {
                  value: 'term',
                  label: text ? `Hledat „${text}“` : termConfig.title,
                  icon: termConfig.icon ?? Search,
              },
          ]
        : []

    const finishEditing = () => {
        setEditing(null)
        setFocusRequest(count => count + 1)
    }

    // Před vykreslením, jinak by orámování pole na okamžik zhaslo.
    useLayoutEffect(() => {
        if (focusRequest > 0) {
            inputRef.current?.focus()
        }
    }, [focusRequest])

    useEffect(() => {
        const handleMouseDown = ({ target }: MouseEvent) => {
            const isInside = target instanceof Node && containerRef.current?.contains(target)

            if (!isInside && !isInFilterPopup(target)) {
                setEditing(null)
                setIsOpen(false)
                setQuery('')
            }
        }

        document.addEventListener('mousedown', handleMouseDown)

        return () => document.removeEventListener('mousedown', handleMouseDown)
    }, [])

    const handleFocus = () => {
        setEditing(null)
        setIsOpen(true)
    }
    const handleQueryChange = (value: string) => {
        setQuery(value)
        setIsOpen(true)
    }
    const handleEscape = () => {
        setIsOpen(false)
        setQuery('')
    }
    // Bez rozepsaného textu Tab pole normálně opustí.
    const handleTab = () => {
        const [first] = [...typeItems, ...termItems]

        if (!text || !first) {
            setIsOpen(false)

            return false
        }

        handleSelect(first.value)

        return true
    }
    const handleBackspace = () => {
        const last = tokens.filter(token => !token.locked).at(-1)

        if (last) {
            onChange(tokens.filter(token => token.id !== last.id))
        }
    }
    const handleClear = () => {
        onChange(tokens.filter(token => token.locked))
        setQuery('')
        finishEditing()
    }

    const handleSelect = (type: string) => {
        const config = configs.find(item => item.type === type)

        if (!config) {
            return
        }

        const token = createToken(config)

        setQuery('')

        if (type === 'term' && text) {
            onChange([...tokens, { ...token, value: text }])

            return
        }

        onChange([...tokens, token])
        setIsOpen(false)
        setEditing({ tokenId: token.id, segment: config.operators ? 'operator' : 'value' })
    }

    return (
        <FilteredSearchContext
            value={{
                configs,
                tokens,
                editing,
                setTokens: onChange,
                setEditing,
                finishEditing,
            }}
        >
            <div
                ref={containerRef}
                role="search"
                className="flex min-h-9 flex-wrap items-center gap-1 rounded-md border border-input bg-transparent p-1 shadow-xs transition-[color,box-shadow] focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 dark:bg-input/30"
            >
                {isLoading ? (
                    <span role="status" className="ml-1.5">
                        <LoaderCircle
                            className="size-4 animate-spin text-muted-foreground"
                            aria-hidden
                        />
                        <span className="sr-only">Hledání…</span>
                    </span>
                ) : (
                    <Search
                        className={cn(
                            'ml-1.5 size-4 shrink-0 text-muted-foreground',
                            tokens.length > 0 && 'max-sm:hidden',
                        )}
                        aria-hidden
                    />
                )}
                {tokens.map(token => {
                    const config = configs.find(item => item.type === token.type)

                    return config ? (
                        <FilterToken key={token.id} token={token} config={config} />
                    ) : (
                        ''
                    )
                })}
                <FilterCombobox
                    ref={inputRef}
                    label="Hledat nebo přidat filtr"
                    placeholder={tokens.length === 0 ? placeholder : 'Přidat filtr'}
                    query={query}
                    items={[...typeItems, ...termItems]}
                    isOpen={isOpen && editing === null && !hasIncompleteToken}
                    disabled={hasIncompleteToken}
                    className="w-full min-w-28 px-1.5 py-0.5"
                    onQueryChange={handleQueryChange}
                    onSelect={handleSelect}
                    onEscape={handleEscape}
                    onTab={handleTab}
                    onEmptyBackspace={handleBackspace}
                    onFocus={handleFocus}
                />
                {tokens.some(token => !token.locked) ? (
                    <button
                        type="button"
                        onClick={handleClear}
                        aria-label="Zrušit všechny filtry"
                        title="Zrušit všechny filtry"
                        className="cursor-pointer rounded-sm p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                    >
                        <X className="size-4" aria-hidden />
                    </button>
                ) : (
                    ''
                )}
            </div>
        </FilteredSearchContext>
    )
}
