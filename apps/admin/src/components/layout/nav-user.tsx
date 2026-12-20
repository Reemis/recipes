'use client'

import { useState } from 'react'

import { ChevronsUpDown, LogOut, UserRound } from 'lucide-react'
import Link from 'next/link'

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
import { UserAvatar } from '@/components/user-avatar'
import { signOut } from '@/lib/auth/client'
import { urls } from '@/lib/urls'

import { ThemeMenu } from './theme-menu'

export type NavUserProps = {
    name: string
    email: string
    image: string | null
}

export const NavUser = ({ name, email, image }: NavUserProps) => {
    const [signingOut, setSigningOut] = useState(false)
    const { isMobile } = useSidebar()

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
                        <UserAvatar name={name} email={email} image={image} />
                        <div className="grid flex-1 text-left text-sm leading-tight">
                            <span className="truncate font-medium">{name}</span>
                            <span className="text-muted-foreground truncate text-xs">{email}</span>
                        </div>
                        <ChevronsUpDown className="ml-auto" />
                    </DropdownMenuTrigger>
                    {/* Ve sbaleném menu je kotvou jen avatar, nabídka potřebuje vlastní šířku. */}
                    <DropdownMenuContent
                        className="min-w-56"
                        side={isMobile ? 'bottom' : 'top'}
                        align="start"
                    >
                        <DropdownMenuGroup>
                            <DropdownMenuLabel>
                                <span className="text-foreground block truncate font-medium">
                                    {name}
                                </span>
                                <span className="block truncate text-xs font-normal">{email}</span>
                            </DropdownMenuLabel>
                        </DropdownMenuGroup>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem render={<Link href={urls.profile()} />}>
                            <UserRound />
                            Profil
                        </DropdownMenuItem>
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
