import type { ReactNode } from 'react'

export type DataTableColumn<Item> = {
    /** U řazeného sloupce stejné jako v `sortableIds` výpisu. */
    id: string
    header: string
    /** Název jen pro čtečku, třeba u sloupce s akcemi. */
    isHeaderHidden?: boolean
    className?: string
    cell: (item: Item) => ReactNode
}

/** Tvary počítaného jména: 1 surovina, 2 suroviny, 5 surovin. */
export type CountForms = { one: string; few: string; other: string }
