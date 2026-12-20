import { parseNumberValue } from './number'
import { DEFAULT_PAGE_SIZE, parsePageSize, type PageSize } from './pagination'
import {
    getCompleteTokens,
    isMultiSelectOperator,
    isTokenComplete,
    isValuelessOperator,
} from './tokens'
import type { Token, TokenConfig } from './types'

export type ListSorting = { id: string; isDesc: boolean } | null

export type ListState = {
    tokens: Token[]
    sorting: ListSorting
    page: number
    pageSize: PageSize
}

export type ListUrlConfig = {
    tokens: readonly TokenConfig[]
    /** Sloupce, podle kterých jde řadit. */
    sortableIds?: readonly string[]
    /** Pohled bez filtru v adrese. Prázdný filtr se pak zapíše jako `[]`. */
    defaultTokens?: readonly Token[]
    defaultPageSize?: PageSize
    /** Předpona parametrů pro víc výpisů na jedné stránce. */
    urlKey?: string
}

/** Kompaktní zápis hotových tokenů, prázdný filtr je `''`. */
export const serializeTokens = (tokens: readonly Token[]) => {
    const complete = getCompleteTokens(tokens)

    return complete.length > 0
        ? JSON.stringify(complete.map(({ type, operator, value }) => [type, operator, value]))
        : ''
}

const isStringArray = (value: unknown): value is string[] =>
    Array.isArray(value) && value.every(item => typeof item === 'string')

const parseJson = (raw: string): unknown => {
    try {
        return JSON.parse(raw)
    } catch {
        return null
    }
}

const parseToken = (
    entry: unknown,
    index: number,
    configs: readonly TokenConfig[],
): Token | null => {
    if (!Array.isArray(entry) || entry.length !== 3) {
        return null
    }

    const [type, operator, value]: unknown[] = entry
    const config = configs.find(item => item.type === type)

    if (!config || (operator !== null && typeof operator !== 'string')) {
        return null
    }

    const isKnownOperator = config.operators
        ? config.operators.some(item => item.value === operator)
        : operator === null

    if (!isKnownOperator || (typeof value !== 'string' && !isStringArray(value))) {
        return null
    }

    const isValueless = isValuelessOperator(config, operator)

    if (!isValueless && Array.isArray(value) !== isMultiSelectOperator(operator)) {
        return null
    }

    if (
        config.valueInputType === 'number' &&
        !isValueless &&
        [value].flat().some(item => parseNumberValue(item) === null)
    ) {
        return null
    }

    const token = { id: `url-${config.type}-${index}`, type: config.type, operator, value }

    return isTokenComplete(token) ? token : null
}

/** Adresa je vstup od uživatele: neznámé typy, operátory a hodnoty se zahodí. */
export const parseTokens = (
    raw: string | null | undefined,
    configs: readonly TokenConfig[],
): Token[] => {
    const entries = raw ? parseJson(raw) : null

    if (!Array.isArray(entries)) {
        return []
    }

    return entries
        .map((entry, index) => parseToken(entry, index, configs))
        .filter(token => token !== null)
        .filter(
            (token, index, all) =>
                !configs.some(config => config.type === token.type && config.unique) ||
                all.findIndex(other => other.type === token.type) === index,
        )
}

const getParamNames = (urlKey?: string) => {
    const prefix = urlKey ? `${urlKey}_` : ''

    return {
        filter: `${prefix}f`,
        sort: `${prefix}sort`,
        page: `${prefix}page`,
        size: `${prefix}size`,
    }
}

const parseSorting = (
    raw: string | null,
    sortableIds: readonly string[] | undefined,
): ListSorting => {
    const [id, direction] = raw?.split(':') ?? []

    return id && sortableIds?.includes(id) && (direction === 'asc' || direction === 'desc')
        ? { id, isDesc: direction === 'desc' }
        : null
}

export const parseListState = (params: URLSearchParams, config: ListUrlConfig): ListState => {
    const names = getParamNames(config.urlKey)
    const filter = params.get(names.filter)
    const page = Number(params.get(names.page))

    return {
        tokens:
            !filter && config.defaultTokens
                ? [...config.defaultTokens]
                : parseTokens(filter, config.tokens),
        sorting: parseSorting(params.get(names.sort), config.sortableIds),
        page: Number.isInteger(page) && page > 1 ? page : 1,
        pageSize: parsePageSize(params.get(names.size), config.defaultPageSize),
    }
}

/** Zapíše stav do kopie `params`, ostatní parametry nechá. Výchozí pohled se do adresy nepíše. */
export const writeListState = (
    params: URLSearchParams,
    { tokens, sorting, page, pageSize }: ListState,
    { defaultTokens, defaultPageSize = DEFAULT_PAGE_SIZE, urlKey }: ListUrlConfig,
) => {
    const next = new URLSearchParams(params)
    const names = getParamNames(urlKey)
    const filter = serializeTokens(tokens)
    const defaultFilter = serializeTokens(defaultTokens ?? [])

    const values = {
        [names.filter]: filter === defaultFilter ? '' : filter || '[]',
        [names.sort]: sorting ? `${sorting.id}:${sorting.isDesc ? 'desc' : 'asc'}` : '',
        [names.page]: page > 1 ? String(page) : '',
        [names.size]: pageSize === defaultPageSize ? '' : String(pageSize),
    }

    Object.entries(values).forEach(([name, value]) => {
        if (value) {
            next.set(name, value)
        } else {
            next.delete(name)
        }
    })

    return next
}

/** Parametry z `searchParams` stránky. */
export const toSearchParams = (params: Record<string, string | string[] | undefined>) =>
    new URLSearchParams(
        Object.entries(params).flatMap(([name, value]) =>
            [value ?? []].flat().map(item => [name, item]),
        ),
    )
