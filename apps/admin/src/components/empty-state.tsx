import type { LucideIcon } from 'lucide-react'

import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'

type EmptyStateProps = {
    icon: LucideIcon
    title: string
    description: string
}

/** Prázdný výpis. */
export const EmptyState = ({ icon: Icon, title, description }: EmptyStateProps) => (
    <Empty>
        <EmptyHeader>
            <EmptyMedia variant="icon">
                <Icon />
            </EmptyMedia>
            <EmptyTitle>{title}</EmptyTitle>
            <EmptyDescription>{description}</EmptyDescription>
        </EmptyHeader>
    </Empty>
)
