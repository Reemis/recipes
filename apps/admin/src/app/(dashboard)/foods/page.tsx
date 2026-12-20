import type { Metadata } from 'next'

import { foods } from '@repo/data-access'

import { FoodManager } from '@/features/foods/components/food-manager'
import { requireSession } from '@/lib/auth/session'

export const metadata: Metadata = {
    title: 'Suroviny',
}

export default async function FoodsPage() {
    await requireSession()

    return <FoodManager items={await foods.getFoods()} />
}
