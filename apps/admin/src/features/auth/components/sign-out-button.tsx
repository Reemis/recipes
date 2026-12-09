'use client'

import { LogOut } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { signOut } from '@/lib/auth/client'
import { urls } from '@/lib/urls'

export const SignOutButton = () => {
    const handleSignOut = async () => {
        await signOut()
        window.location.href = urls.login()
    }

    return (
        <Button variant="outline" onClick={handleSignOut}>
            <LogOut />
            Odhlásit se
        </Button>
    )
}
