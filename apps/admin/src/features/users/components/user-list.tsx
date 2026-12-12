'use client'

import { useAction } from 'next-safe-action/hooks'
import { toast } from 'sonner'

import type { users } from '@repo/data-access'

import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import { UserAvatar } from '@/components/user-avatar'
import { deactivateUserAction, reactivateUserAction } from '@/features/users/actions'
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

const showError = ({ error }: { error: { serverError?: string } }) => {
    toast.error(error.serverError ?? 'Akce se nezdařila')
}

/** Přepínač aktivní / deaktivovaný přímo ve výpisu. */
const UserStatusSwitch = ({
    user,
    disabled,
}: {
    user: users.UserAdminListItem
    disabled: boolean
}) => {
    const deactivate = useAction(deactivateUserAction, {
        onSuccess: () => toast.success('Uživatel deaktivován'),
        onError: showError,
    })
    const reactivate = useAction(reactivateUserAction, {
        onSuccess: () => toast.success('Uživatel znovu aktivován'),
        onError: showError,
    })

    const handleChange = (checked: boolean) => {
        if (checked) {
            reactivate.execute({ userId: user.id })
        } else {
            deactivate.execute({ userId: user.id })
        }
    }

    return (
        <Switch
            checked={user.status === 'active'}
            onCheckedChange={handleChange}
            disabled={disabled || deactivate.isPending || reactivate.isPending}
            aria-label={`${user.name}: aktivní účet`}
        />
    )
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
                <TableHead className="w-20">Stav</TableHead>
                <TableHead>Jméno</TableHead>
                <TableHead>E-mail</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Vytvořen</TableHead>
                <TableHead>Poslední přihlášení</TableHead>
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
                            {isInvitation ? (
                                <Badge variant={USER_STATUS_BADGE[user.status]}>
                                    {USER_STATUS_LABELS[user.status]}
                                </Badge>
                            ) : (
                                <UserStatusSwitch
                                    user={user}
                                    disabled={!canUpdate || isCurrentUser}
                                />
                            )}
                        </TableCell>
                        <TableCell>
                            <div className="flex items-center gap-3">
                                <UserAvatar name={user.name} email={user.email} size="sm" />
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
                            {siteDate.formatDate(user.createdAt)}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                            {user.lastLoginAt ? siteDate.formatDateTime(user.lastLoginAt) : 'Nikdy'}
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
