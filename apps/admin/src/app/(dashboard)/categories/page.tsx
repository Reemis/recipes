import type { Metadata } from 'next'

import { categories } from '@repo/data-access'

import { CategoryManager } from '@/features/categories/components/category-manager'
import { requireSession } from '@/lib/auth/session'

export const metadata: Metadata = {
    title: 'Kategorie',
}

export default async function CategoriesPage() {
    await requireSession()

    return <CategoryManager tree={await categories.getCategoryTree()} />
}
