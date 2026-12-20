import { FOOD_GROUPS, type FoodGroup } from '@repo/db/schema'

export const FOOD_GROUP_LABELS: Record<FoodGroup, string> = {
    vegetable: 'Zelenina',
    fruit: 'Ovoce',
    bakery: 'Pečivo',
    meat: 'Maso',
    seafood: 'Ryby a mořské plody',
    dairy: 'Mléčné výrobky a vejce',
    grain: 'Mouka a obiloviny',
    legume: 'Luštěniny',
    nut: 'Ořechy a semínka',
    spice: 'Koření a bylinky',
    oil: 'Oleje a tuky',
    sweetener: 'Sladidla',
    canned: 'Konzervy a omáčky',
    beverage: 'Nápoje',
    frozen: 'Mražené',
    other: 'Ostatní',
}

export const FOOD_COUNT_FORMS = { one: 'surovina', few: 'suroviny', other: 'surovin' }

export const FOOD_GROUP_OPTIONS = FOOD_GROUPS.map(group => ({
    value: group,
    label: FOOD_GROUP_LABELS[group],
}))
