'use client'

import type { ReactNode } from 'react'

import { MoreHorizontal, Pencil, Trash2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

type RowActionsProps = {
    /** Název záznamu do popisku tlačítka. */
    label: string
    /** Položky navíc mezi úpravou a smazáním. */
    children?: ReactNode
    onEdit: () => void
    onDelete: () => void
}

/** Nabídka na konci řádku tabulky. */
export const RowActions = ({ label, children, onEdit, onDelete }: RowActionsProps) => (
    <DropdownMenu>
        <DropdownMenuTrigger
            render={<Button variant="ghost" size="icon-sm" aria-label={`Akce pro ${label}`} />}
        >
            <MoreHorizontal />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-auto min-w-44">
            <DropdownMenuItem onClick={onEdit}>
                <Pencil />
                Upravit
            </DropdownMenuItem>
            {children}
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onClick={onDelete}>
                <Trash2 />
                Smazat
            </DropdownMenuItem>
        </DropdownMenuContent>
    </DropdownMenu>
)
