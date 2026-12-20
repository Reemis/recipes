export const PAGE_SIZES = [50, 100, 250, 500, 'all'] as const

export type PageSize = (typeof PAGE_SIZES)[number]

export const DEFAULT_PAGE_SIZE: PageSize = 50

export const parsePageSize = (raw: string | null, fallback: PageSize = DEFAULT_PAGE_SIZE) =>
    PAGE_SIZES.find(size => String(size) === raw) ?? fallback

const EDGE_COUNT = 5

const range = (start: number, end: number) =>
    Array.from({ length: end - start + 1 }, (_, index) => start + index)

/**
 * Čísla stránek s první, poslední a okolím aktuální, `null` je vynechaný úsek. Položek je vždy
 * stejně, tlačítka se proto při listování neposouvají.
 */
export const getPageNumbers = (page: number, pageCount: number): (number | null)[] => {
    if (pageCount <= EDGE_COUNT + 2) {
        return range(1, pageCount)
    }

    if (page < EDGE_COUNT) {
        return [...range(1, EDGE_COUNT), null, pageCount]
    }

    if (page > pageCount - EDGE_COUNT + 1) {
        return [1, null, ...range(pageCount - EDGE_COUNT + 1, pageCount)]
    }

    return [1, null, page - 1, page, page + 1, null, pageCount]
}
