/** Ručně zadané číslo na jednotný zápis (`1 500,5` → `1500.5`), neplatné na `null`. */
export const normalizeNumberInput = (raw: string): string | null => {
    const compact = raw.replace(/\s/g, '').replace(',', '.')

    if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(compact)) {
        return null
    }

    return String(Number(compact))
}

export const parseNumberValue = (value: unknown): number | null => {
    if (typeof value === 'number') {
        return Number.isFinite(value) ? value : null
    }

    const normalized = typeof value === 'string' ? normalizeNumberInput(value) : null

    return normalized === null ? null : Number(normalized)
}
