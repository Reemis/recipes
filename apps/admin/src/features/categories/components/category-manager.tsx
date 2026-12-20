'use client'

import { useState } from 'react'

import { FolderTree, Plus } from 'lucide-react'
import { useAction } from 'next-safe-action/hooks'
import { toast } from 'sonner'

import type { categories } from '@repo/data-access'

import { DeleteDialog } from '@/components/delete-dialog'
import { EmptyState } from '@/components/empty-state'
import { PageContent } from '@/components/layout/page-content'
import { PageHeader, PageHeaderTitle } from '@/components/layout/page-header'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { deleteCategoryAction } from '@/features/categories/actions'
import type { SaveCategoryData } from '@/features/categories/schema'

import { CategoryDialog } from './category-dialog'
import { CategoryRow } from './category-row'

export const CategoryManager = ({ tree }: { tree: categories.CategoryWithChildren[] }) => {
    // Hodnoty zůstávají i po zavření dialogů, aby obsah nezmizel během animace.
    const [formValues, setFormValues] = useState<SaveCategoryData>({
        id: null,
        name: '',
        parentId: '',
    })
    const [formOpen, setFormOpen] = useState(false)
    const [deleted, setDeleted] = useState<categories.CategoryItem | null>(null)
    const [deleteOpen, setDeleteOpen] = useState(false)

    const { execute, isPending } = useAction(deleteCategoryAction, {
        onSuccess: () => {
            toast.success('Kategorie smazána')
            setDeleteOpen(false)
        },
        onError: ({ error }) => toast.error(error.serverError ?? 'Kategorii se nepodařilo smazat'),
    })

    const openNew = (parentId: string) => {
        setFormValues({ id: null, name: '', parentId })
        setFormOpen(true)
    }

    const openEdit = ({ id, name, parentId }: categories.CategoryItem) => {
        setFormValues({ id, name, parentId: parentId ?? '' })
        setFormOpen(true)
    }

    const openDelete = (category: categories.CategoryItem) => {
        if (tree.some(({ id, children }) => id === category.id && children.length > 0)) {
            toast.error('Kategorii nelze smazat, dokud obsahuje podkategorie')

            return
        }

        setDeleted(category)
        setDeleteOpen(true)
    }

    const handleNew = () => openNew('')

    const handleDelete = () => {
        if (deleted) {
            execute({ id: deleted.id })
        }
    }

    return (
        <>
            <PageHeader className="justify-between">
                <PageHeaderTitle>Kategorie</PageHeaderTitle>
                <Button onClick={handleNew}>
                    <Plus />
                    Přidat kategorii
                </Button>
            </PageHeader>
            <PageContent>
                {tree.length === 0 ? (
                    <EmptyState
                        icon={FolderTree}
                        title="Žádné kategorie"
                        description="Vytvořte první kategorii, například Polévky nebo Dezerty. Kategorie lze dále členit na podkategorie."
                    />
                ) : (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Název</TableHead>
                                <TableHead className="w-32">Vytvořeno</TableHead>
                                <TableHead className="w-12">
                                    <span className="sr-only">Akce</span>
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {tree
                                .flatMap(category => [category, ...category.children])
                                .map(category => (
                                    <CategoryRow
                                        key={category.id}
                                        category={category}
                                        onAddChild={openNew}
                                        onEdit={openEdit}
                                        onDelete={openDelete}
                                    />
                                ))}
                        </TableBody>
                    </Table>
                )}
            </PageContent>

            <CategoryDialog
                open={formOpen}
                values={formValues}
                tree={tree}
                onOpenChange={setFormOpen}
            />
            <DeleteDialog
                open={deleteOpen}
                title="Smazat kategorii?"
                description={`Kategorie „${deleted?.name ?? ''}“ bude trvale odstraněna.`}
                pending={isPending}
                onConfirm={handleDelete}
                onOpenChange={setDeleteOpen}
            />
        </>
    )
}
