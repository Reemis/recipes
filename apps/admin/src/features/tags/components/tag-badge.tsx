import type { TagColor } from '@repo/db/schema'

import { Badge } from '@/components/ui/badge'
import { tagColorProps } from '@/features/tags/tag-color'
import { cn } from '@/lib/utils'

type TagBadgeProps = {
    name: string
    color: TagColor
    className?: string
}

export const TagBadge = ({ name, color, className }: TagBadgeProps) => (
    <Badge
        {...tagColorProps(color)}
        className={cn('max-w-full rounded-full bg-tag-bg text-tag-text', className)}
    >
        <span className="truncate">{name}</span>
    </Badge>
)
