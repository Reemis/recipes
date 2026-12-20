import { useEffect, useEffectEvent, useRef, useState } from 'react'

import { getTermQueries, type Token } from '@/lib/filters'

const SEARCH_DELAY_MS = 300

/** Vrátí ID záznamů (`getRowId`), které výrazu odpovídají na serveru. */
export type TermSearch = (term: string) => Promise<string[]>

/**
 * Hybridní hledání: výraz se hledá v prohlížeči a navíc na serveru, v polích, která výpis nemá
 * (postup, ingredience). Výsledky se drží podle výrazu, pozdní odpověď proto nic nepřepíše.
 */
export const useTermSearch = (tokens: readonly Token[], search: TermSearch | undefined) => {
    const [hits, setHits] = useState<ReadonlyMap<string, ReadonlySet<string>>>(new Map())
    const [failedKey, setFailedKey] = useState<string | null>(null)
    const pendingRef = useRef(new Set<string>())

    const terms = search ? getTermQueries(tokens) : []
    const termsKey = terms.join('\n')
    const isSearching = termsKey !== failedKey && terms.some(term => !hits.has(term))

    const runSearch = useEffectEvent(async (term: string) => {
        if (!search || hits.has(term) || pendingRef.current.has(term)) {
            return
        }

        pendingRef.current.add(term)

        try {
            const ids = await search(term)

            setHits(previous => new Map(previous).set(term, new Set(ids)))
        } catch {
            // Zůstane shoda z prohlížeče, po změně výrazu se hledá znovu.
            setFailedKey(termsKey)
        } finally {
            pendingRef.current.delete(term)
        }
    })

    useEffect(() => {
        if (!termsKey) {
            return
        }

        const timeout = setTimeout(() => {
            termsKey.split('\n').forEach(term => void runSearch(term))
        }, SEARCH_DELAY_MS)

        return () => clearTimeout(timeout)
    }, [termsKey])

    const isServerHit = (id: string, term: string) => hits.get(term)?.has(id) ?? false

    return { isSearching, isServerHit }
}
