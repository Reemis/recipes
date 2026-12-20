import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { PAGE_SIZES, type PageSize } from '@/lib/filters'

import { Pagination } from './pagination'
import type { CountForms } from './types'

export type DataTableFooterProps = {
    page: number
    pageCount: number
    pageSize: PageSize
    totalCount: number
    countForms: CountForms
    onPageChange: (page: number) => void
    onPageSizeChange: (pageSize: PageSize) => void
}

const SIZE_OPTIONS: { value: PageSize; label: string }[] = PAGE_SIZES.map(size => ({
    value: size,
    label: size === 'all' ? 'Vše' : String(size),
}))

const numberFormat = new Intl.NumberFormat('cs')
const pluralRules = new Intl.PluralRules('cs')

const formatCount = (count: number, forms: CountForms) => {
    const rule = pluralRules.select(count)
    const form = rule === 'one' || rule === 'few' ? forms[rule] : forms.other

    return `${numberFormat.format(count)} ${form}`
}

/** Velikost stránky vlevo, stránky uprostřed, počet záznamů vpravo. */
export const DataTableFooter = ({
    page,
    pageCount,
    pageSize,
    totalCount,
    countForms,
    onPageChange,
    onPageSizeChange,
}: DataTableFooterProps) => {
    const getCountText = () => {
        const total = formatCount(totalCount, countForms)

        if (pageSize === 'all' || pageCount <= 1) {
            return total
        }

        const start = numberFormat.format((page - 1) * pageSize + 1)
        const end = numberFormat.format(Math.min(page * pageSize, totalCount))

        return `${start}–${end} z ${total}`
    }

    const handleSizeChange = (size: PageSize | null) => {
        if (size) {
            onPageSizeChange(size)
        }
    }

    return (
        <div className="flex flex-col items-center gap-3 md:grid md:grid-cols-[1fr_auto_1fr]">
            <div className="order-2 md:order-1">
                <Select<PageSize>
                    items={SIZE_OPTIONS}
                    value={pageSize}
                    onValueChange={handleSizeChange}
                >
                    <SelectTrigger size="sm" className="w-20" aria-label="Počet řádků na stránce">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        {SIZE_OPTIONS.map(option => (
                            <SelectItem key={option.value} value={option.value}>
                                {option.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
            <div className="order-1 md:order-2">
                {pageCount > 1 ? (
                    <Pagination page={page} pageCount={pageCount} onChange={onPageChange} />
                ) : (
                    ''
                )}
            </div>
            <p
                className="order-3 text-sm text-muted-foreground md:justify-self-end"
                aria-live="polite"
            >
                {getCountText()}
            </p>
        </div>
    )
}
