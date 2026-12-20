'use client'

import { useState } from 'react'

import { Carrot, Plus, SearchX } from 'lucide-react'
import { useAction } from 'next-safe-action/hooks'
import { toast } from 'sonner'

import type { foods } from '@repo/data-access'

import { DeleteDialog } from '@/components/delete-dialog'
import { EmptyState } from '@/components/empty-state'
import { PageContent } from '@/components/layout/page-content'
import { PageHeader, PageHeaderTitle } from '@/components/layout/page-header'
import { RowActions } from '@/components/row-actions'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import { deleteFoodAction } from '@/features/foods/actions'
import { FOOD_GROUP_LABELS } from '@/features/foods/constants'
import type { SaveFoodData } from '@/features/foods/schema'
import { toSearchText } from '@/lib/search'

import { FoodDialog } from './food-dialog'
import { FoodFilter, type GroupFilter } from './food-filter'

const NEW_FOOD: SaveFoodData = { id: null, name: '', group: 'other', isStaple: false }

export const FoodManager = ({ items }: { items: foods.FoodItem[] }) => {
    const [search, setSearch] = useState('')
    const [group, setGroup] = useState<GroupFilter>('all')
    // Hodnoty zůstávají i po zavření dialogů, aby obsah nezmizel během animace.
    const [formValues, setFormValues] = useState(NEW_FOOD)
    const [formOpen, setFormOpen] = useState(false)
    const [deleted, setDeleted] = useState<foods.FoodItem | null>(null)
    const [deleteOpen, setDeleteOpen] = useState(false)

    const { execute, isPending } = useAction(deleteFoodAction, {
        onSuccess: () => {
            toast.success('Surovina smazána')
            setDeleteOpen(false)
        },
        onError: ({ error }) => toast.error(error.serverError ?? 'Surovinu se nepodařilo smazat'),
    })

    const searchText = toSearchText(search)
    const visibleItems = items.filter(
        food =>
            (group === 'all' || food.group === group) &&
            toSearchText(food.name).includes(searchText),
    )

    const handleNew = () => {
        setFormValues(NEW_FOOD)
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
                <PageHeaderTitle>Suroviny</PageHeaderTitle>
                <Button onClick={handleNew}>
                    <Plus />
                    Přidat surovinu
                </Button>
            </PageHeader>
            <PageContent>
                {items.length > 0 ? (
                    <FoodFilter
                        search={search}
                        group={group}
                        onSearchChange={setSearch}
                        onGroupChange={setGroup}
                    />
                ) : (
                    <EmptyState
                        icon={Carrot}
                        title="Žádné suroviny"
                        description="Vytvořte první surovinu, například Mrkev nebo Mléko."
                    />
                )}
                {items.length > 0 && visibleItems.length === 0 ? (
                    <EmptyState
                        icon={SearchX}
                        title="Nic nenalezeno"
                        description="Zkuste jiný název nebo skupinu."
                    />
                ) : (
                    ''
                )}
                {visibleItems.length > 0 ? (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Název</TableHead>
                                <TableHead>Skupina</TableHead>
                                <TableHead className="w-12">
                                    <span className="sr-only">Akce</span>
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {visibleItems.map(food => {
                                const handleEdit = () => {
                                    setFormValues(food)
                                    setFormOpen(true)
                                }
                                const handleDeleteClick = () => {
                                    setDeleted(food)
                                    setDeleteOpen(true)
                                }

                                return (
                                    <TableRow key={food.id}>
                                        <TableCell className="font-medium whitespace-normal">
                                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                                <button
                                                    type="button"
                                                    onClick={handleEdit}
                                                    className="cursor-pointer text-left underline-offset-4 hover:underline"
                                                >
                                                    {food.name}
                                                </button>
                                                {food.isStaple ? (
                                                    <Badge variant="outline">Obvykle doma</Badge>
                                                ) : (
                                                    ''
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell className="whitespace-normal text-muted-foreground">
                                            {FOOD_GROUP_LABELS[food.group]}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <RowActions
                                                label={food.name}
                                                onEdit={handleEdit}
                                                onDelete={handleDeleteClick}
                                            />
                                        </TableCell>
                                    </TableRow>
                                )
                            })}
                        </TableBody>
                    </Table>
                ) : (
                    ''
                )}
            </PageContent>

            <FoodDialog open={formOpen} values={formValues} onOpenChange={setFormOpen} />
            <DeleteDialog
                open={deleteOpen}
                title="Smazat surovinu?"
                description={`Surovina „${deleted?.name ?? ''}“ bude trvale odstraněna.`}
                pending={isPending}
                onConfirm={handleDelete}
                onOpenChange={setDeleteOpen}
            />
        </>
    )
}
