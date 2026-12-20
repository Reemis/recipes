import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import type { ListSorting } from '@/lib/filters'

import { DataTableFooter, type DataTableFooterProps } from './data-table-footer'
import { SortableHeader } from './sortable-header'
import type { DataTableColumn } from './types'

type DataTableProps<Item> = {
    columns: readonly DataTableColumn<Item>[]
    /** Řádky aktuální stránky. */
    rows: readonly Item[]
    getRowId: (item: Item) => string
    emptyMessage: string
    sortableIds?: readonly string[]
    sorting: ListSorting
    onSortingToggle: (id: string) => void
    footer: DataTableFooterProps
}

const getDirection = (id: string, sorting: ListSorting) => {
    if (sorting?.id !== id) {
        return 'none'
    }

    return sorting.isDesc ? 'descending' : 'ascending'
}

/** Tabulka podle sloupců s patičkou. Řadí a stránkuje volající (`EntityList`). */
export const DataTable = <Item,>({
    columns,
    rows,
    getRowId,
    emptyMessage,
    sortableIds = [],
    sorting,
    onSortingToggle,
    footer,
}: DataTableProps<Item>) => (
    <div className="flex flex-col gap-4">
        <Table>
            <TableHeader>
                <TableRow>
                    {columns.map(({ id, header, isHeaderHidden, className }) => {
                        const direction = getDirection(id, sorting)

                        const handleToggle = () => onSortingToggle(id)

                        return sortableIds.includes(id) ? (
                            <TableHead key={id} className={className} aria-sort={direction}>
                                <SortableHeader
                                    title={header}
                                    direction={direction}
                                    onToggle={handleToggle}
                                />
                            </TableHead>
                        ) : (
                            <TableHead key={id} className={className}>
                                {isHeaderHidden ? (
                                    <span className="sr-only">{header}</span>
                                ) : (
                                    header
                                )}
                            </TableHead>
                        )
                    })}
                </TableRow>
            </TableHeader>
            <TableBody>
                {rows.length > 0 ? (
                    rows.map(item => (
                        <TableRow key={getRowId(item)}>
                            {columns.map(({ id, className, cell }) => (
                                <TableCell key={id} className={className}>
                                    {cell(item)}
                                </TableCell>
                            ))}
                        </TableRow>
                    ))
                ) : (
                    <TableRow className="hover:bg-transparent">
                        <TableCell
                            colSpan={columns.length}
                            className="h-24 text-center text-muted-foreground"
                        >
                            {emptyMessage}
                        </TableCell>
                    </TableRow>
                )}
            </TableBody>
        </Table>
        <DataTableFooter {...footer} />
    </div>
)
