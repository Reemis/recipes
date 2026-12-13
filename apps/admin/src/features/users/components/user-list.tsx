'use client'

import type { users } from '@repo/data-access'

import { Badge } from '@/components/ui/badge'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import { UserAvatar } from '@/components/user-avatar'
import { USER_STATUS_BADGE, USER_STATUS_LABELS } from '@/features/users/constants'
import { ROLE_LABELS } from '@/lib/acl'
import { siteDate } from '@/lib/date'

import { UserActions } from './user-actions'

type UserListProps = {
    users: users.UserAdminListItem[]
    currentUserId: string
    canUpdate: boolean
    canDelete: boolean
    canInvite: boolean
}

export const UserList = ({
    users,
    currentUserId,
    canUpdate,
    canDelete,
    canInvite,
}: UserListProps) => (
    <Table>
        <TableHeader>
            <TableRow>
                <TableHead>Jméno</TableHead>
                <TableHead>E-mail</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Poslední přihlášení</TableHead>
                <TableHead>Stav</TableHead>
                <TableHead className="w-12">
                    <span className="sr-only">Akce</span>
                </TableHead>
            </TableRow>
        </TableHeader>
        <TableBody>
            {users.map(user => {
                const isInvitation = user.invitationId !== null
                const isCurrentUser = user.id === currentUserId

                return (
                    <TableRow key={user.id}>
                        <TableCell>
                            <div className="flex items-center gap-3">
                                <UserAvatar
                                    name={user.name}
                                    email={user.email}
                                    image={user.image}
                                    size="sm"
                                />
                                <span className="font-medium">
                                    {user.name || (
                                        <span className="text-muted-foreground">
                                            Čeká na aktivaci
                                        </span>
                                    )}
                                </span>
                            </div>
                        </TableCell>
                        <TableCell className="text-muted-foreground">{user.email}</TableCell>
                        <TableCell>
                            <Badge variant={isInvitation ? 'outline' : 'secondary'}>
                                {ROLE_LABELS[user.role]}
                            </Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                            {user.lastLoginAt ? siteDate.formatDateTime(user.lastLoginAt) : 'Nikdy'}
                        </TableCell>
                        <TableCell>
                            <Badge variant={USER_STATUS_BADGE[user.status]}>
                                {USER_STATUS_LABELS[user.status]}
                            </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                            <UserActions
                                user={user}
                                isCurrentUser={isCurrentUser}
                                canUpdate={canUpdate}
                                canDelete={canDelete}
                                canInvite={canInvite}
                            />
                        </TableCell>
                    </TableRow>
                )
            })}
        </TableBody>
    </Table>
)
