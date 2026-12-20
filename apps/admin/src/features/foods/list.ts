import { House, Shapes } from 'lucide-react'

import { ENTITY_OPERATORS, SINGLE_SELECT_OPERATORS, type ListUrlConfig } from '@/lib/filters'

import { FOOD_GROUP_OPTIONS } from './constants'

/** Filtry a řazení výpisu surovin, společné pro stránku i výpis. */
export const FOOD_LIST: ListUrlConfig = {
    tokens: [
        { type: 'term', title: 'Hledat v názvu', operators: null },
        {
            type: 'group',
            title: 'Skupina',
            icon: Shapes,
            unique: true,
            operators: ENTITY_OPERATORS,
            options: FOOD_GROUP_OPTIONS.map(({ value, label }) => ({ value, title: label })),
        },
        {
            type: 'staple',
            title: 'Obvykle doma',
            icon: House,
            unique: true,
            operators: SINGLE_SELECT_OPERATORS,
            options: [
                { value: 'yes', title: 'Ano' },
                { value: 'no', title: 'Ne' },
            ],
        },
    ],
    sortableIds: ['name', 'group'],
}
