'use client'

import { useEffect } from 'react'

import { Carrot, ChefHat, FolderTree, LayoutDashboard, Tag, Users } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupContent,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarRail,
    useSidebar,
} from '@/components/ui/sidebar'
import { urls } from '@/lib/urls'

import { NavUser, type NavUserProps } from './nav-user'

const navigation = [
    { label: 'Přehled', href: urls.dashboard(), icon: LayoutDashboard },
    { label: 'Kategorie', href: urls.categories(), icon: FolderTree },
    { label: 'Štítky', href: urls.tags(), icon: Tag },
    { label: 'Suroviny', href: urls.foods(), icon: Carrot },
    { label: 'Uživatelé', href: urls.users(), icon: Users },
]

export const AppSidebar = (user: NavUserProps) => {
    const pathname = usePathname()
    const { setOpenMobile } = useSidebar()

    // Na mobilu je menu vysouvací panel, po přechodu na jinou stránku se zavře.
    useEffect(() => {
        setOpenMobile(false)
    }, [pathname, setOpenMobile])

    return (
        // Šířka sbaleného menu bez 2 px navíc, které shadcn počítá na okraj (tady žádný není).
        <Sidebar
            variant="inset"
            collapsible="icon"
            className="group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+(--spacing(4)))]"
        >
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" render={<Link href={urls.dashboard()} />}>
                            <span className="bg-brand flex size-8 shrink-0 items-center justify-center rounded-lg text-white">
                                <ChefHat className="size-4" />
                            </span>
                            <span className="truncate text-base font-bold">Recepty</span>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>
            <SidebarContent>
                <SidebarGroup>
                    <SidebarGroupContent>
                        <SidebarMenu>
                            {navigation.map(item => (
                                <SidebarMenuItem key={item.href}>
                                    <SidebarMenuButton
                                        render={<Link href={item.href} />}
                                        isActive={
                                            item.href === urls.dashboard()
                                                ? pathname === item.href
                                                : pathname.startsWith(item.href)
                                        }
                                        tooltip={item.label}
                                    >
                                        <item.icon />
                                        <span>{item.label}</span>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            ))}
                        </SidebarMenu>
                    </SidebarGroupContent>
                </SidebarGroup>
            </SidebarContent>
            <SidebarFooter>
                <NavUser {...user} />
            </SidebarFooter>
            <SidebarRail className="after:inset-y-5 after:-translate-x-1/2 after:rounded-full after:transition-colors hover:after:bg-ring" />
        </Sidebar>
    )
}
