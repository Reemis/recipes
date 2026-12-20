import type { Metadata } from 'next'

import { tags } from '@repo/data-access'

import { TagManager } from '@/features/tags/components/tag-manager'
import { requireSession } from '@/lib/auth/session'

export const metadata: Metadata = {
    title: 'Štítky',
}

export default async function TagsPage() {
    await requireSession()

    return <TagManager items={await tags.getTags()} />
}
