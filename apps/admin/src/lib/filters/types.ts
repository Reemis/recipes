import type { ComponentType, ReactNode } from 'react'

export type FilterIcon = ComponentType<{ className?: string }>

export type Token = {
    id: string
    /** Typ z `TokenConfig`, `term` je volné hledání. */
    type: string
    /** `null` jen u `term`. */
    operator: string | null
    /** Pole u operátorů s více hodnotami, u rozsahu dvojice od a do. */
    value: string | string[]
    /** Zamčený token nejde upravit ani smazat. */
    locked?: boolean
}

export type Operator = {
    value: string
    description: string
    default?: boolean
    /** Operátor bez hodnoty (je vyplněno), token je po jeho výběru hotový. */
    noValue?: boolean
}

export type TokenOption = {
    value: string
    title: string
    icon?: FilterIcon
    /** Nadpis skupiny v nabídce, hodnoty jedné skupiny patří za sebe. */
    group?: string
}

export type TokenConfig = {
    type: string
    title: string
    icon?: FilterIcon
    /** Ve filtru nejvýš jednou. */
    unique?: boolean
    /** V nabídce typů není, token vznikne jen programově nebo z adresy. */
    hidden?: boolean
    /** `null` u volného hledání. */
    operators: readonly Operator[] | null
    valueInputType?: 'autocomplete' | 'text' | 'number' | 'date'
    /** Text za napsaným číslem (`min` → 30 min). */
    suffix?: string
    options?: readonly TokenOption[]
    renderValue?: (option: TokenOption) => ReactNode
}
