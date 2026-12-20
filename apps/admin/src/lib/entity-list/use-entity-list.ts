import { useEffect, useEffectEvent, useRef, useState } from 'react'

import { toast } from 'sonner'

import {
    convertValueForOperator,
    createToken,
    filterData,
    getCompleteTokens,
    parseListState,
    writeListState,
    type ClientFilterConfig,
    type ListState,
    type ListUrlConfig,
    type PageSize,
    type Token,
} from '@/lib/filters'

import { useTermSearch, type TermSearch } from './use-term-search'

const FETCH_DELAY_MS = 300
// Safari povolí nejvýš 100 zápisů do historie za 30 sekund.
const URL_DELAY_MS = 300

type ClientMode<Item> = {
    /** Všechny záznamy, filtruje, řadí a stránkuje prohlížeč. */
    client: ClientFilterConfig<Item> & {
        /** Vzestupné porovnání podle sloupce z `sortableIds`. */
        sorters?: Record<string, (a: Item, b: Item) => number>
        /** Hledání výrazu navíc na serveru (hybrid). */
        searchTerm?: TermSearch
    }
    server?: undefined
}

type ServerMode<Item> = {
    client?: undefined
    /** `data` jsou jen řádky stránky z `initialState`, další načte `fetchPage`. */
    server: {
        fetchPage: (state: ListState) => Promise<{ rows: Item[]; totalCount: number }>
        totalCount: number
        /** Změna načte stejnou stránku znovu bez ukazatele načítání. */
        refreshKey?: string | number
    }
}

export type EntityListOptions<Item> = {
    data: Item[]
    getRowId: (item: Item) => string
    /** Filtr, řazení a stránka v adrese, stejná konfigurace jako v `parseListState` stránky. */
    list: ListUrlConfig
    /** Stav z `searchParams`, aby první vykreslení na serveru odpovídalo adrese. */
    initialState: ListState
    /** `false` pro výpis uvnitř detailu nebo dialogu. */
    isInUrl?: boolean
} & (ClientMode<Item> | ServerMode<Item>)

const getStateKey = (state: ListState) =>
    writeListState(new URLSearchParams(), state, { tokens: [] }).toString()

const getCurrentUrl = () => `${window.location.pathname}${window.location.search}`

/** Výpis s filtrem, řazením a stránkováním: v prohlížeči, na serveru nebo hybridně. */
export const useEntityList = <Item>({
    data,
    getRowId,
    list,
    initialState,
    isInUrl = true,
    client,
    server,
}: EntityListOptions<Item>) => {
    const [state, setState] = useState(initialState)
    const [serverPage, setServerPage] = useState({
        rows: data,
        totalCount: server?.totalCount ?? 0,
    })
    const [isFetching, setIsFetching] = useState(false)

    const { tokens, sorting, pageSize } = state
    const { isSearching, isServerHit } = useTermSearch(tokens, client?.searchTerm)

    const stateKey = getStateKey(state)
    const isServer = server !== undefined
    const refreshKey = server?.refreshKey

    const requestRef = useRef(0)
    const requestedKeyRef = useRef(stateKey)
    const refreshedKeyRef = useRef(refreshKey)
    const writtenKeyRef = useRef(stateKey)
    const urlRef = useRef<string | null>(null)

    const resetServerPage = useEffectEvent(() => {
        requestRef.current += 1
        setServerPage({ rows: data, totalCount: server?.totalCount ?? 0 })
        setIsFetching(false)
    })

    // Po `revalidatePath` přijdou nové řádky stránky, rozběhnuté načítání už neplatí.
    useEffect(() => {
        if (isServer) {
            resetServerPage()
        }
    }, [isServer, data])

    const loadPage = useEffectEvent(async (request: number) => {
        if (!server) {
            return
        }

        try {
            const page = await server.fetchPage({ ...state, tokens: getCompleteTokens(tokens) })

            if (requestRef.current === request) {
                setServerPage(page)
            }
        } catch {
            if (requestRef.current === request) {
                toast.error('Výpis se nepodařilo načíst')
            }
        } finally {
            if (requestRef.current === request) {
                setIsFetching(false)
            }
        }
    })

    useEffect(() => {
        const isSameState = requestedKeyRef.current === stateKey

        if (!isServer || (isSameState && refreshedKeyRef.current === refreshKey)) {
            return
        }

        requestedKeyRef.current = stateKey
        refreshedKeyRef.current = refreshKey
        requestRef.current += 1

        const request = requestRef.current

        if (!isSameState) {
            setIsFetching(true)
        }

        const timeout = setTimeout(() => void loadPage(request), isSameState ? 0 : FETCH_DELAY_MS)

        return () => clearTimeout(timeout)
    }, [isServer, stateKey, refreshKey])

    const writeUrl = useEffectEvent(() => {
        const params = writeListState(new URLSearchParams(window.location.search), state, list)
        const query = params.toString()

        writtenKeyRef.current = stateKey
        // `null`, ne `history.state`: jinak Next změnu adresy nezaregistruje a po obnovení dat
        // by vrátil adresu bez filtru.
        window.history.pushState(
            null,
            '',
            query ? `${window.location.pathname}?${query}` : window.location.pathname,
        )
        urlRef.current = getCurrentUrl()
    })

    useEffect(() => {
        if (!isInUrl || writtenKeyRef.current === stateKey) {
            return
        }

        const timeout = setTimeout(() => writeUrl(), URL_DELAY_MS)

        return () => clearTimeout(timeout)
    }, [isInUrl, stateKey])

    const readUrl = useEffectEvent(() => {
        const next = parseListState(new URLSearchParams(window.location.search), list)
        const nextKey = getStateKey(next)

        writtenKeyRef.current = nextKey
        urlRef.current = getCurrentUrl()

        if (nextKey !== stateKey) {
            setState(next)
        }
    })

    useEffect(() => {
        if (!isInUrl) {
            return
        }

        const handlePopState = () => readUrl()

        window.addEventListener('popstate', handlePopState)

        return () => window.removeEventListener('popstate', handlePopState)
    }, [isInUrl])

    // Po každém vykreslení: odkaz na stejnou stránku s jinou adresou komponentu nepřipojí znovu
    // ani nevyvolá `popstate`. Při návratu navíc může přijít starší `initialState` z cache.
    useEffect(() => {
        if (isInUrl && urlRef.current !== getCurrentUrl()) {
            readUrl()
        }
    })

    const getClientRows = () => {
        if (!client) {
            return []
        }

        const rows = filterData(data, tokens, client, (item, term) =>
            isServerHit(getRowId(item), term),
        )
        const compare = sorting ? client.sorters?.[sorting.id] : undefined

        return compare
            ? rows.sort((a, b) => (sorting?.isDesc ? compare(b, a) : compare(a, b)))
            : rows
    }

    const clientRows = getClientRows()
    const totalCount = isServer ? serverPage.totalCount : clientRows.length
    const pageCount = pageSize === 'all' ? 1 : Math.max(1, Math.ceil(totalCount / pageSize))
    const page = Math.min(state.page, pageCount)

    // Změna filtru i řazení vrací na první stránku.
    const setTokens = (next: Token[]) => setState({ ...state, tokens: next, page: 1 })
    const setPageSize = (next: PageSize) => setState({ ...state, pageSize: next, page: 1 })
    const setPage = (next: number) => {
        setState({ ...state, page: next })
        // Stránkování je pod výpisem, nová stránka se čte od začátku.
        window.scrollTo({ top: 0 })
    }

    const toggleSorting = (id: string) => {
        const isCurrent = sorting?.id === id

        // Vzestupně, sestupně, výchozí pořadí.
        setState({
            ...state,
            sorting: isCurrent && sorting.isDesc ? null : { id, isDesc: isCurrent },
            page: 1,
        })
    }

    /** Filtr kliknutím na hodnotu v buňce, nahradí token stejného typu. */
    const filterBy = (type: string, value: string) => {
        const config = list.tokens.find(item => item.type === type)

        if (!config) {
            return
        }

        const token = createToken(config)
        const operator = config.operators?.some(item => item.value === '=') ? '=' : token.operator

        setTokens([
            ...tokens.filter(item => item.type !== type),
            { ...token, operator, value: convertValueForOperator(operator, value) },
        ])
    }

    const getVisibleRows = () => {
        if (isServer) {
            return serverPage.rows
        }

        return pageSize === 'all'
            ? clientRows
            : clientRows.slice((page - 1) * pageSize, page * pageSize)
    }

    return {
        rows: getVisibleRows(),
        tokens,
        sorting,
        page,
        pageCount,
        pageSize,
        totalCount,
        isFetching,
        isSearching,
        /** Výpis je zúžený, prázdný výsledek tedy neznamená prázdná data. */
        isFiltered: getCompleteTokens(tokens).length > 0,
        setTokens,
        setPage,
        setPageSize,
        toggleSorting,
        filterBy,
    }
}
