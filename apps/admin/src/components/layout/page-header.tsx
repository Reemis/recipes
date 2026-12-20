import type { ComponentProps } from 'react'

import { cn } from '@/lib/utils'

/**
 * Hlavička stránky: nadpis vlevo, akce vpravo. Při scrollování drží nahoře a obsah pod ní
 * prosvítá rozmazaný. Zaoblení kopíruje kartu (`SidebarInset`), ta přesah neořezává.
 */
export const PageHeader = ({ className, ...props }: ComponentProps<'div'>) => (
    <div
        className={cn(
            'sticky top-0 z-10 flex min-h-16 items-center gap-4 border-b bg-inset/80 px-5 py-3 backdrop-blur-sm md:rounded-t-xl lg:px-6',
            className,
        )}
        {...props}
    />
)

export const PageHeaderTitle = ({ className, ...props }: ComponentProps<'h1'>) => (
    <h1 className={cn('text-lg font-bold md:text-2xl', className)} {...props} />
)
