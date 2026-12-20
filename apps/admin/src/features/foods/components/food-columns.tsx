import type { foods } from '@repo/data-access'

import type { DataTableColumn } from '@/components/data-table'
import { EntityListFilterValue } from '@/components/entity-list'
import { RowActions } from '@/components/row-actions'
import { Badge } from '@/components/ui/badge'
import { FOOD_GROUP_LABELS } from '@/features/foods/constants'

type FoodColumnsOptions = {
    onEdit: (food: foods.FoodItem) => void
    onDelete: (food: foods.FoodItem) => void
}

export const createFoodColumns = ({
    onEdit,
    onDelete,
}: FoodColumnsOptions): DataTableColumn<foods.FoodItem>[] => [
    {
        id: 'name',
        header: 'Název',
        className: 'whitespace-normal',
        cell: food => {
            const handleClick = () => onEdit(food)

            return (
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium">
                    <button
                        type="button"
                        onClick={handleClick}
                        className="cursor-pointer text-left underline-offset-4 hover:underline"
                    >
                        {food.name}
                    </button>
                    {food.isStaple ? <Badge variant="outline">Obvykle doma</Badge> : ''}
                </div>
            )
        },
    },
    {
        id: 'group',
        header: 'Skupina',
        className: 'whitespace-normal',
        cell: food => (
            <span className="text-muted-foreground">
                <EntityListFilterValue type="group" value={food.group}>
                    {FOOD_GROUP_LABELS[food.group]}
                </EntityListFilterValue>
            </span>
        ),
    },
    {
        id: 'actions',
        header: 'Akce',
        isHeaderHidden: true,
        className: 'w-12 text-right',
        cell: food => {
            const handleEdit = () => onEdit(food)
            const handleDelete = () => onDelete(food)

            return <RowActions label={food.name} onEdit={handleEdit} onDelete={handleDelete} />
        },
    },
]
