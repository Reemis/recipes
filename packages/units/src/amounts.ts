import { UNITS, type UnitId } from './units'

export type Amount = {
    /** `null` u jednotek bez množství (dle chuti). */
    value: number | null
    unit: UnitId
}

export type AmountSum = {
    /** Jedna položka, když se vše sečetlo, jinak víc vedle sebe (200 g + 3 stroužky). */
    amounts: Amount[]
    /** Součet obsahuje odhad z objemu na hmotnost. */
    isApproximate: boolean
}

const numberFormat = new Intl.NumberFormat('cs', { maximumFractionDigits: 2 })
const pluralRules = new Intl.PluralRules('cs')

const APPROXIMATE_STEP_G = 5

/** „500 g“, „2 lžíce“, „0,5 lžíce“, „dle chuti“. */
export const formatAmount = ({ value, unit }: Amount) => {
    const { label, forms } = UNITS[unit]

    if (value === null) {
        return label ?? forms?.one ?? ''
    }

    // Tvar podle zaokrouhleného čísla, jinak by 1,999 dalo „2 lžic“.
    const rounded = Math.round(value * 100) / 100
    const rule = pluralRules.select(rounded)
    const form = rule === 'one' || rule === 'few' || rule === 'many' ? rule : 'other'

    return `${numberFormat.format(rounded)} ${label ?? forms?.[form] ?? ''}`.trim()
}

const toReadable = (value: number, base: 'g' | 'ml'): Amount => {
    if (value >= 1000) {
        return { value: value / 1000, unit: base === 'g' ? 'kg' : 'l' }
    }

    if (base === 'ml' && value >= 100) {
        return { value: value / 100, unit: 'dl' }
    }

    return { value, unit: base }
}

/**
 * Sečte množství jedné suroviny. Hmotnost i objem sčítá přesně, kusy podle jednotky. Objem
 * s hmotností sloučí, jen když zná `gramsPer100Ml`, jinak zůstanou vedle sebe.
 */
export const sumAmounts = (
    items: readonly Amount[],
    gramsPer100Ml: number | null = null,
): AmountSum => {
    const totals = { g: 0, ml: 0 }
    const volumeUnits = new Set<UnitId>()
    const others = new Map<UnitId, number | null>()

    for (const { value, unit } of items) {
        const { base, factor } = UNITS[unit]

        if (value !== null && base && factor) {
            totals[base] += value * factor

            if (base === 'ml') {
                volumeUnits.add(unit)
            }
        } else {
            const previous = others.get(unit) ?? null

            others.set(unit, value === null ? previous : (previous ?? 0) + value)
        }
    }

    const isApproximate = totals.g > 0 && totals.ml > 0 && gramsPer100Ml !== null

    if (isApproximate) {
        const grams = totals.g + (totals.ml * gramsPer100Ml) / 100

        totals.g = Math.round(grams / APPROXIMATE_STEP_G) * APPROXIMATE_STEP_G
        totals.ml = 0
    }

    const amounts: Amount[] = []

    if (totals.g > 0) {
        amounts.push(toReadable(totals.g, 'g'))
    }

    if (totals.ml > 0) {
        const [unit] = volumeUnits
        const { forms, factor } = UNITS[unit ?? 'ml']

        // Samé lžíce zůstanou lžícemi, jinak mililitry.
        amounts.push(
            unit && volumeUnits.size === 1 && forms && factor
                ? { value: totals.ml / factor, unit }
                : toReadable(totals.ml, 'ml'),
        )
    }

    others.forEach((value, unit) => amounts.push({ value, unit }))

    return { amounts, isApproximate }
}
