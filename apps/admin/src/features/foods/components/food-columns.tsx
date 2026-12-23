import type { foods } from '@repo/data-access'

import type { DataTableColumn } from '@/components/data-table'
import { EntityListFilterValue } from '@/components/entity-list'
import { RowActions } from '@/components/row-actions'
import { FOOD_GROUP_LABELS } from '@/features/foods/constants'

import { PantrySwitch } from './pantry-switch'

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
                <button
                    type="button"
                    onClick={handleClick}
                    className="cursor-pointer text-left font-medium underline-offset-4 hover:underline"
                >
                    {food.name}
                </button>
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
        id: 'pantry',
        header: 'Ve spíži',
        className: 'w-24',
        cell: food => <PantrySwitch food={food} />,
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
