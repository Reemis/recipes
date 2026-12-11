import type { Metadata } from 'next'

import { Greeting } from '@/components/greeting'
import { PageHeader, PageHeaderTitle } from '@/components/layout/page-header'
import { requireSession } from '@/lib/auth/session'

export const metadata: Metadata = {
    title: 'Přehled',
}

export default async function DashboardPage() {
    const { user } = await requireSession()

    return (
        <PageHeader>
            <div>
                <PageHeaderTitle>
                    <Greeting name={user.name} />
                </PageHeaderTitle>
                <p className="text-muted-foreground text-sm">Přehled vaší kuchařky</p>
            </div>
        </PageHeader>
    )
}
