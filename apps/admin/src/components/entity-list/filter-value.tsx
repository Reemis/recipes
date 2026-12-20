'use client'

import { createContext, use, type ReactNode } from 'react'

import type { TokenConfig } from '@/lib/filters'

type EntityListFilterContextValue = {
    configs: readonly TokenConfig[]
    filterBy: (type: string, value: string) => void
}

export const EntityListFilterContext = createContext<EntityListFilterContextValue | null>(null)

type EntityListFilterValueProps = {
    /** Typ tokenu z konfigurace výpisu. */
    type: string
    value: string
    children: ReactNode
}

/** Obsah buňky, který kliknutím vyfiltruje výpis podle své hodnoty. */
export const EntityListFilterValue = ({ type, value, children }: EntityListFilterValueProps) => {
    const filter = use(EntityListFilterContext)
    const config = filter?.configs.find(item => item.type === type)

    if (!filter || !config) {
        return children
    }

    const title = config.options?.find(option => option.value === value)?.title ?? value

    const handleClick = () => filter.filterBy(type, value)

    return (
        <button
            type="button"
            onClick={handleClick}
            title={`Filtrovat: ${config.title} je ${title}`}
            className="cursor-pointer text-left underline-offset-4 hover:underline"
        >
            {children}
        </button>
    )
}
