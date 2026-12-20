'use client'

import type { MouseEvent, ReactNode, RefObject } from 'react'

import { Popover as PopoverPrimitive } from '@base-ui/react/popover'

import { cn } from '@/lib/utils'

type FilterPopupProps = {
    anchor: RefObject<HTMLElement | null>
    className?: string
    children: ReactNode
}

/** Je cíl události uvnitř některé nabídky filtru? Nabídky jsou v portálu, mimo pole. */
export const isInFilterPopup = (target: EventTarget | null) =>
    target instanceof Element && target.closest('[data-slot=filter-popup]') !== null

// Klik na položku nechá fokus v poli, vlastní pole nabídky ho dostat musí.
const handleMouseDown = (event: MouseEvent<HTMLDivElement>) => {
    if (!(event.target instanceof Element && event.target.closest('input'))) {
        event.preventDefault()
    }
}

/** Nabídka pod segmentem. Base UI ji jen umístí, otevření a zavření řídí volající. */
export const FilterPopup = ({ anchor, className, children }: FilterPopupProps) => (
    <PopoverPrimitive.Root open modal={false}>
        <PopoverPrimitive.Portal>
            <PopoverPrimitive.Positioner
                anchor={anchor}
                side="bottom"
                align="start"
                sideOffset={6}
                className="isolate z-50"
            >
                <PopoverPrimitive.Popup
                    data-slot="filter-popup"
                    role="presentation"
                    initialFocus={false}
                    finalFocus={false}
                    onMouseDown={handleMouseDown}
                    className={cn(
                        'w-60 rounded-md bg-popover p-1 text-sm text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-none',
                        className,
                    )}
                >
                    {children}
                </PopoverPrimitive.Popup>
            </PopoverPrimitive.Positioner>
        </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
)
