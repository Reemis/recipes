import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react'

const ICONS = { ascending: ArrowUp, descending: ArrowDown, none: ChevronsUpDown }

type SortableHeaderProps = {
    title: string
    direction: keyof typeof ICONS
    onToggle: () => void
}

/** Přepíná vzestupně, sestupně a výchozí pořadí. */
export const SortableHeader = ({ title, direction, onToggle }: SortableHeaderProps) => {
    const Icon = ICONS[direction]

    return (
        <button
            type="button"
            onClick={onToggle}
            className="-ml-1 flex cursor-pointer items-center gap-1 rounded-sm px-1 py-0.5 hover:bg-muted"
        >
            {title}
            <Icon className="size-3.5 text-muted-foreground" aria-hidden />
        </button>
    )
}
