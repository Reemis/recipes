import type { ComponentProps } from 'react'

import Link from 'next/link'

import { cn } from '@/lib/utils'

export const AuthLink = ({ className, ...props }: ComponentProps<typeof Link>) => (
    <Link
        className={cn(
            'text-muted-foreground hover:text-foreground text-sm transition-colors hover:underline',
            className,
        )}
        {...props}
    />
)
