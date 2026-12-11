import type { ComponentProps } from 'react'

import { cn } from '@/lib/utils'

/** Hlavička stránky: nadpis vlevo, akce vpravo. Drží se nahoře při rolování. */
export const PageHeader = ({ className, ...props }: ComponentProps<'div'>) => (
    <div
        className={cn(
            'bg-background/80 sticky top-0 z-10 flex min-h-16 items-center gap-4 border-b px-5 py-3 backdrop-blur-sm lg:px-6',
            className,
        )}
        {...props}
    />
)

export const PageHeaderTitle = ({ className, ...props }: ComponentProps<'h1'>) => (
    <h1 className={cn('text-lg font-bold md:text-2xl', className)} {...props} />
)
