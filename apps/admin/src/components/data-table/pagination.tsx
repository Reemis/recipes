import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Ellipsis } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { getPageNumbers } from '@/lib/filters'

type PaginationProps = {
    page: number
    pageCount: number
    onChange: (page: number) => void
}

export const Pagination = ({ page, pageCount, onChange }: PaginationProps) => {
    const handleFirst = () => onChange(1)
    const handlePrevious = () => onChange(page - 1)
    const handleNext = () => onChange(page + 1)
    const handleLast = () => onChange(pageCount)

    const isFirst = page <= 1
    const isLast = page >= pageCount

    return (
        <nav className="flex items-center rounded-lg bg-muted" aria-label="Stránkování">
            <Button
                variant="ghost"
                size="icon"
                onClick={handleFirst}
                disabled={isFirst}
                aria-label="První stránka"
                className="max-sm:hidden"
            >
                <ChevronsLeft />
            </Button>
            <Button
                variant="ghost"
                size="icon"
                onClick={handlePrevious}
                disabled={isFirst}
                aria-label="Předchozí stránka"
            >
                <ChevronLeft />
            </Button>
            {getPageNumbers(page, pageCount).map((number, index) => {
                if (number === null) {
                    return (
                        <span
                            key={`gap-${index}`}
                            className="flex size-9 items-center justify-center text-muted-foreground max-sm:w-5"
                            aria-hidden
                        >
                            <Ellipsis className="size-4" />
                        </span>
                    )
                }

                const isCurrent = number === page
                const handleClick = () => onChange(number)

                return (
                    <Button
                        key={number}
                        variant={isCurrent ? 'default' : 'ghost'}
                        size="icon"
                        onClick={handleClick}
                        aria-label={`Stránka ${number}`}
                        aria-current={isCurrent ? 'page' : undefined}
                        className="tabular-nums"
                    >
                        {number}
                    </Button>
                )
            })}
            <Button
                variant="ghost"
                size="icon"
                onClick={handleNext}
                disabled={isLast}
                aria-label="Další stránka"
            >
                <ChevronRight />
            </Button>
            <Button
                variant="ghost"
                size="icon"
                onClick={handleLast}
                disabled={isLast}
                aria-label="Poslední stránka"
                className="max-sm:hidden"
            >
                <ChevronsRight />
            </Button>
        </nav>
    )
}
