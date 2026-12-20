'use client'

import { useState } from 'react'

import { Plus, Tag } from 'lucide-react'
import { useAction } from 'next-safe-action/hooks'
import { toast } from 'sonner'

import type { tags } from '@repo/data-access'

import { DeleteDialog } from '@/components/delete-dialog'
import { EmptyState } from '@/components/empty-state'
import { PageContent } from '@/components/layout/page-content'
import { PageHeader, PageHeaderTitle } from '@/components/layout/page-header'
import { RowActions } from '@/components/row-actions'
import { Button } from '@/components/ui/button'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import { deleteTagAction } from '@/features/tags/actions'
import type { SaveTagData } from '@/features/tags/schema'
import { siteDate } from '@/lib/date'

import { TagBadge } from './tag-badge'
import { TagDialog } from './tag-dialog'

const NEW_TAG: SaveTagData = { id: null, name: '', color: 'gray' }

export const TagManager = ({ items }: { items: tags.TagItem[] }) => {
    // Hodnoty zůstávají i po zavření dialogů, aby obsah nezmizel během animace.
    const [formValues, setFormValues] = useState(NEW_TAG)
    const [formOpen, setFormOpen] = useState(false)
    const [deleted, setDeleted] = useState<tags.TagItem | null>(null)
    const [deleteOpen, setDeleteOpen] = useState(false)

    const { execute, isPending } = useAction(deleteTagAction, {
        onSuccess: () => {
            toast.success('Štítek smazán')
            setDeleteOpen(false)
        },
        onError: ({ error }) => toast.error(error.serverError ?? 'Štítek se nepodařilo smazat'),
    })

    const handleNew = () => {
        setFormValues(NEW_TAG)
        setFormOpen(true)
    }

    const handleDelete = () => {
        if (deleted) {
            execute({ id: deleted.id })
        }
    }

    return (
        <>
            <PageHeader className="justify-between">
                <PageHeaderTitle>Štítky</PageHeaderTitle>
                <Button onClick={handleNew}>
                    <Plus />
                    Přidat štítek
                </Button>
            </PageHeader>
            <PageContent>
                {items.length === 0 ? (
                    <EmptyState
                        icon={Tag}
                        title="Žádné štítky"
                        description="Vytvořte první štítek, například Rychlé, Bez lepku nebo Na grilování."
                    />
                ) : (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Štítek</TableHead>
                                <TableHead className="w-32">Vytvořeno</TableHead>
                                <TableHead className="w-12">
                                    <span className="sr-only">Akce</span>
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {items.map(tag => {
                                const handleEdit = () => {
                                    setFormValues({ id: tag.id, name: tag.name, color: tag.color })
                                    setFormOpen(true)
                                }
                                const handleDeleteClick = () => {
                                    setDeleted(tag)
                                    setDeleteOpen(true)
                                }

                                return (
                                    <TableRow key={tag.id}>
                                        <TableCell>
                                            <TagBadge name={tag.name} color={tag.color} />
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">
                                            {siteDate.formatDate(tag.createdAt)}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <RowActions
                                                label={tag.name}
                                                onEdit={handleEdit}
                                                onDelete={handleDeleteClick}
                                            />
                                        </TableCell>
                                    </TableRow>
                                )
                            })}
                        </TableBody>
                    </Table>
                )}
            </PageContent>

            <TagDialog open={formOpen} values={formValues} onOpenChange={setFormOpen} />
            <DeleteDialog
                open={deleteOpen}
                title="Smazat štítek?"
                description={`Štítek „${deleted?.name ?? ''}“ bude trvale odstraněn.`}
                pending={isPending}
                onConfirm={handleDelete}
                onOpenChange={setDeleteOpen}
            />
        </>
    )
}
