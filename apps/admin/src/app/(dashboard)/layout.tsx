import type { ReactNode } from 'react'

import { AppSidebar } from '@/components/layout/app-sidebar'
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar'
import { requireSession } from '@/lib/auth/session'

export default async function DashboardLayout({ children }: { children: ReactNode }) {
    const { user } = await requireSession()

    return (
        <SidebarProvider>
            <AppSidebar name={user.name} email={user.email} image={user.image ?? null} />
            <SidebarInset className="bg-inset surface-glow md:ring-1 md:ring-inset-ring">
                <div className="flex h-12 items-center px-3 md:hidden">
                    <SidebarTrigger />
                </div>
                {children}
            </SidebarInset>
        </SidebarProvider>
    )
}
