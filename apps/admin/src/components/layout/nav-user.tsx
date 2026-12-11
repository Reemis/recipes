'use client'

import { useState } from 'react'

import { ChevronsUpDown, LogOut } from 'lucide-react'

import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    useSidebar,
} from '@/components/ui/sidebar'
import { signOut } from '@/lib/auth/client'
import { urls } from '@/lib/urls'

import { ThemeMenu } from './theme-menu'

export type NavUserProps = {
    name: string
    email: string
}

export const NavUser = ({ name, email }: NavUserProps) => {
    const [signingOut, setSigningOut] = useState(false)
    const { isMobile } = useSidebar()

    const initials = name
        .split(' ')
        .map(part => part.charAt(0))
        .join('')
        .slice(0, 2)
        .toUpperCase()

    const handleSignOut = async () => {
        setSigningOut(true)
        await signOut()
        window.location.href = urls.login()
    }

    return (
        <SidebarMenu>
            <SidebarMenuItem>
                <DropdownMenu>
                    <DropdownMenuTrigger render={<SidebarMenuButton size="lg" />}>
                        <Avatar className="size-8 rounded-lg">
                            <AvatarFallback className="rounded-lg">{initials}</AvatarFallback>
                        </Avatar>
                        <div className="grid flex-1 text-left text-sm leading-tight">
                            <span className="truncate font-medium">{name}</span>
                            <span className="text-muted-foreground truncate text-xs">{email}</span>
                        </div>
                        <ChevronsUpDown className="ml-auto" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                        className="min-w-(--anchor-width)"
                        side={isMobile ? 'bottom' : 'top'}
                        align="start"
                    >
                        <DropdownMenuGroup>
                            <DropdownMenuLabel>
                                <span className="text-foreground block font-medium">{name}</span>
                                <span className="block text-xs font-normal">{email}</span>
                            </DropdownMenuLabel>
                        </DropdownMenuGroup>
                        <DropdownMenuSeparator />
                        <ThemeMenu />
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={handleSignOut} disabled={signingOut}>
                            <LogOut />
                            {signingOut ? 'Odhlašování…' : 'Odhlásit se'}
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </SidebarMenuItem>
        </SidebarMenu>
    )
}
