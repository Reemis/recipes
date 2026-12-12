import { Plus } from 'lucide-react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { users } from '@repo/data-access'

import { PageContent } from '@/components/layout/page-content'
import { PageHeader, PageHeaderTitle } from '@/components/layout/page-header'
import { Button } from '@/components/ui/button'
import { InviteUserDialog } from '@/features/users/components/invite-user-dialog'
import { UserList } from '@/features/users/components/user-list'
import { defineAbilityFor, toUserRole } from '@/lib/acl'
import { requireSession } from '@/lib/auth/session'

export const metadata: Metadata = {
    title: 'Uživatelé',
}

export default async function UsersPage() {
    const { user } = await requireSession()
    const ability = defineAbilityFor({ id: user.id, role: toUserRole(user.role) })

    if (ability.cannot('read', 'User')) {
        notFound()
    }

    const canInvite = ability.can('create', 'User')
    const allUsers = await users.getAllUsersWithInvitations()

    return (
        <>
            <PageHeader className="justify-between">
                <PageHeaderTitle>Uživatelé</PageHeaderTitle>
                {canInvite ? (
                    <InviteUserDialog
                        trigger={
                            <Button>
                                <Plus />
                                Pozvat uživatele
                            </Button>
                        }
                    />
                ) : (
                    ''
                )}
            </PageHeader>
            <PageContent>
                <UserList
                    users={allUsers}
                    currentUserId={user.id}
                    canUpdate={ability.can('update', 'User')}
                    canDelete={ability.can('delete', 'User')}
                    canInvite={canInvite}
                />
            </PageContent>
        </>
    )
}
