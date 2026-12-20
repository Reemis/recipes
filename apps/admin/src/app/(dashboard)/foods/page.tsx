import type { Metadata } from 'next'

import { foods } from '@repo/data-access'

import { FoodManager } from '@/features/foods/components/food-manager'
import { FOOD_LIST } from '@/features/foods/list'
import { requireSession } from '@/lib/auth/session'
import { parseListState, toSearchParams } from '@/lib/filters'

export const metadata: Metadata = {
    title: 'Suroviny',
}

export default async function FoodsPage({ searchParams }: PageProps<'/foods'>) {
    await requireSession()

    const initialState = parseListState(toSearchParams(await searchParams), FOOD_LIST)

    return <FoodManager items={await foods.getFoods()} initialState={initialState} />
}
