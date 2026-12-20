'use client'

import { createContext, use } from 'react'

import type { Token, TokenConfig } from '@/lib/filters'

export type TokenSegment = 'type' | 'operator' | 'value'
export type TokenEditing = { tokenId: string; segment: TokenSegment } | null

type FilteredSearchContextValue = {
    configs: readonly TokenConfig[]
    tokens: Token[]
    editing: TokenEditing
    setTokens: (tokens: Token[]) => void
    setEditing: (editing: TokenEditing) => void
    /** Ukončí úpravu tokenu a vrátí fokus do hlavního pole. */
    finishEditing: () => void
}

export const FilteredSearchContext = createContext<FilteredSearchContextValue | null>(null)

export const useFilteredSearch = () => {
    const context = use(FilteredSearchContext)

    if (!context) {
        throw new Error('useFilteredSearch patří dovnitř FilteredSearch')
    }

    return context
}
