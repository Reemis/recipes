'use client'

import { CornerDownRight, Plus } from 'lucide-react'

import type { categories } from '@repo/data-access'

import { RowActions } from '@/components/row-actions'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { TableCell, TableRow } from '@/components/ui/table'
import { siteDate } from '@/lib/date'

type CategoryRowProps = {
    category: categories.CategoryItem
    onAddChild: (parentId: string) => void
    onEdit: (category: categories.CategoryItem) => void
    onDelete: (category: categories.CategoryItem) => void
}

export const CategoryRow = ({ category, onAddChild, onEdit, onDelete }: CategoryRowProps) => {
    const isChild = category.parentId !== null

    const handleAddChild = () => onAddChild(category.id)
    const handleEdit = () => onEdit(category)
    const handleDelete = () => onDelete(category)

    return (
        <TableRow className={isChild ? 'bg-muted/30' : undefined}>
            <TableCell className={isChild ? 'pl-8 font-medium' : 'font-medium'}>
                <div className="flex items-center gap-2">
                    {isChild ? (
                        <CornerDownRight
                            className="size-4 text-muted-foreground/60"
                            aria-label="Podkategorie"
                        />
                    ) : (
                        ''
                    )}
                    <button
                        type="button"
                        onClick={handleEdit}
                        className="cursor-pointer underline-offset-4 hover:underline"
                    >
                        {category.name}
                    </button>
                </div>
            </TableCell>
            <TableCell className="text-muted-foreground">
                {siteDate.formatDate(category.createdAt)}
            </TableCell>
            <TableCell className="text-right">
                <RowActions label={category.name} onEdit={handleEdit} onDelete={handleDelete}>
                    {isChild ? (
                        ''
                    ) : (
                        <DropdownMenuItem onClick={handleAddChild}>
                            <Plus />
                            Přidat podkategorii
                        </DropdownMenuItem>
                    )}
                </RowActions>
            </TableCell>
        </TableRow>
    )
}
