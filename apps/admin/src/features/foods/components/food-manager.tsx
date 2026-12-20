'use client'

import { useState } from 'react'

import { Carrot, Plus } from 'lucide-react'
import { useAction } from 'next-safe-action/hooks'
import { toast } from 'sonner'

import type { foods } from '@repo/data-access'

import { DeleteDialog } from '@/components/delete-dialog'
import { EntityList } from '@/components/entity-list'
import { PageContent } from '@/components/layout/page-content'
import { PageHeader, PageHeaderTitle } from '@/components/layout/page-header'
import { Button } from '@/components/ui/button'
import { deleteFoodAction } from '@/features/foods/actions'
import { FOOD_COUNT_FORMS, FOOD_GROUP_LABELS } from '@/features/foods/constants'
import { FOOD_LIST } from '@/features/foods/list'
import type { SaveFoodData } from '@/features/foods/schema'
import { matchValue, type ClientFilterConfig, type ListState } from '@/lib/filters'

import { createFoodColumns } from './food-columns'
import { FoodDialog } from './food-dialog'

const NEW_FOOD: SaveFoodData = { id: null, name: '', group: 'other', isStaple: false }

const collator = new Intl.Collator('cs')

const CLIENT: ClientFilterConfig<foods.FoodItem> & {
    sorters: Record<string, (a: foods.FoodItem, b: foods.FoodItem) => number>
} = {
    getSearchTexts: food => [food.name],
    matchers: {
        group: (food, token) => matchValue(food.group, token),
        staple: (food, token) => matchValue(food.isStaple ? 'yes' : 'no', token),
    },
    sorters: {
        name: (a, b) => collator.compare(a.name, b.name),
        group: (a, b) => collator.compare(FOOD_GROUP_LABELS[a.group], FOOD_GROUP_LABELS[b.group]),
    },
}

const getFoodId = (food: foods.FoodItem) => food.id

type FoodManagerProps = {
    items: foods.FoodItem[]
    initialState: ListState
}

export const FoodManager = ({ items, initialState }: FoodManagerProps) => {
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

    const handleNew = () => {
        setFormValues(NEW_FOOD)
        setFormOpen(true)
    }

    const handleEdit = (food: foods.FoodItem) => {
        setFormValues(food)
        setFormOpen(true)
    }

    const handleDeleteClick = (food: foods.FoodItem) => {
        setDeleted(food)
        setDeleteOpen(true)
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
                <EntityList
                    columns={createFoodColumns({ onEdit: handleEdit, onDelete: handleDeleteClick })}
                    data={items}
                    getRowId={getFoodId}
                    list={FOOD_LIST}
                    initialState={initialState}
                    client={CLIENT}
                    countForms={FOOD_COUNT_FORMS}
                    empty={{
                        icon: Carrot,
                        title: 'Žádné suroviny',
                        description: 'Vytvořte první surovinu, například Mrkev nebo Mléko.',
                    }}
                    emptyFilterMessage="Filtru neodpovídá žádná surovina"
                />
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
