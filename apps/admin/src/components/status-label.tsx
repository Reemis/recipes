'use client'

import type { ReactNode } from 'react'

import { useDelayedStatus } from '@repo/hooks'

type StatusLabelProps<Status extends string> = {
    status: Status
    /** Popisky všech stavů. V DOM jsou pořád, patří do nich jen text a ikony, nic klikatelného. */
    labels: Record<Status, ReactNode>
    /** Čekací stav, ukáže se se zpožděním. Tlačítko kolem zamyká volající podle `status` hned. */
    busyStatus?: Status
}

/**
 * Popisek tlačítka nebo odkazu podle stavu akce: texty se prolnou a šířka plynule přejde.
 * Zobrazený stav nese `data-state`, tlačítko na něj dosáhne přes `has-data-[state=…]`.
 */
export const StatusLabel = <Status extends string>({
    status,
    labels,
    busyStatus,
}: StatusLabelProps<Status>) => {
    const shownStatus = useDelayedStatus(status, busyStatus)
    const entries = Object.entries<ReactNode>(labels)

    return (
        <span data-state={shownStatus} className="relative inline-flex whitespace-nowrap">
            {/* Neviditelné popisky drží šířku. Každý má vlastní mřížku: ve společné by se `fr`
                počítalo z nejdelšího popisku a šířka by se neměnila. */}
            {entries.map(([key, label]) => (
                <span
                    key={key}
                    aria-hidden
                    data-active={key === shownStatus || undefined}
                    className="invisible grid grid-cols-[0fr] transition-[grid-template-columns] duration-200 data-active:grid-cols-[1fr] motion-reduce:transition-none"
                >
                    <span className="min-w-0 overflow-hidden">{label}</span>
                </span>
            ))}
            {/* Ořez skrytých: delší popisek by u kraje okna přidal vodorovné posouvání. */}
            {entries.map(([key, label]) => (
                <span
                    key={key}
                    aria-hidden={key !== shownStatus}
                    data-active={key === shownStatus || undefined}
                    className="absolute inset-0 flex items-center justify-center overflow-x-clip opacity-0 transition-opacity duration-200 data-active:overflow-x-visible data-active:opacity-100 motion-reduce:transition-none"
                >
                    <span>{label}</span>
                </span>
            ))}
        </span>
    )
}
