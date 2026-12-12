import type { ComponentProps } from 'react'

import { cn } from '@/lib/utils'

/** Obsah stránky pod `PageHeader`, se stejným vodorovným odsazením. */
export const PageContent = ({ className, ...props }: ComponentProps<'div'>) => (
    <div className={cn('flex flex-col gap-6 px-5 py-6 lg:px-6', className)} {...props} />
)
