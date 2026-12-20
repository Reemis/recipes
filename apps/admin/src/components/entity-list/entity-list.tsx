'use client'

import type { LucideIcon } from 'lucide-react'

import { DataTable, type CountForms, type DataTableColumn } from '@/components/data-table'
import { EmptyState } from '@/components/empty-state'
import { FilteredSearch } from '@/components/filtered-search'
import { useEntityList, type EntityListOptions } from '@/lib/entity-list'
import { cn } from '@/lib/utils'

import { EntityListFilterContext } from './filter-value'

type EntityListProps<Item> = EntityListOptions<Item> & {
    columns: readonly DataTableColumn<Item>[]
    countForms: CountForms
    placeholder?: string
    /** Místo celého výpisu, když žádný záznam neexistuje. */
    empty: { icon: LucideIcon; title: string; description: string }
    /** Řádek tabulky, když filtru nic neodpovídá. */
    emptyFilterMessage: string
}

/** Výpis: filtr, tabulka, stránkování a prázdné stavy. Režim určí `client` nebo `server`. */
export const EntityList = <Item,>(props: EntityListProps<Item>) => {
    const { data, getRowId, list, columns, countForms, placeholder, empty, emptyFilterMessage } =
        props
    const state = useEntityList(props)

    const isEmpty = props.server ? state.totalCount === 0 && !state.isFiltered : data.length === 0

    if (isEmpty) {
        return <EmptyState {...empty} />
    }

    const isLoading = state.isFetching || state.isSearching

    return (
        <EntityListFilterContext value={{ configs: list.tokens, filterBy: state.filterBy }}>
            <div className="flex flex-col gap-4">
                <FilteredSearch
                    configs={list.tokens}
                    tokens={state.tokens}
                    placeholder={placeholder}
                    isLoading={isLoading}
                    onChange={state.setTokens}
                />
                <div
                    aria-busy={isLoading}
                    className={cn(
                        'transition-opacity',
                        state.isFetching && 'pointer-events-none opacity-60',
                    )}
                >
                    <DataTable
                        columns={columns}
                        rows={state.rows}
                        getRowId={getRowId}
                        emptyMessage={state.isSearching ? 'Hledání…' : emptyFilterMessage}
                        sortableIds={list.sortableIds}
                        sorting={state.sorting}
                        onSortingToggle={state.toggleSorting}
                        footer={{
                            page: state.page,
                            pageCount: state.pageCount,
                            pageSize: state.pageSize,
                            totalCount: state.totalCount,
                            countForms,
                            onPageChange: state.setPage,
                            onPageSizeChange: state.setPageSize,
                        }}
                    />
                </div>
            </div>
        </EntityListFilterContext>
    )
}
