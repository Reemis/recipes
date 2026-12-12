'use client'

import { useEffect } from 'react'

import { ChefHat, LayoutDashboard, Users } from 'lucide-react'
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
        <Sidebar variant="inset" collapsible="icon">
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
            <SidebarRail />
        </Sidebar>
    )
}
