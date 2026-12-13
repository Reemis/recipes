import type { users } from '@repo/data-access'

import { Badge } from '@/components/ui/badge'
import { DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { UserAvatar } from '@/components/user-avatar'
import { USER_STATUS_BADGE, USER_STATUS_LABELS } from '@/features/users/constants'
import { ROLE_LABELS } from '@/lib/acl'

type UserDialogHeaderProps = {
    user: users.UserAdminListItem
    /** Účel dialogu pro čtečky obrazovky (vidět je jen jméno). */
    action: string
}

/** Hlavička dialogů nad uživatelem nebo pozvánkou: avatar, jméno, e-mail, role a stav. */
export const UserDialogHeader = ({ user, action }: UserDialogHeaderProps) => (
    <DialogHeader className="flex-row items-center gap-3.5 border-b-0 pt-4 pb-0">
        <UserAvatar name={user.name} email={user.email} image={user.image} size="lg" />
        <div className="flex min-w-0 flex-col gap-1">
            <DialogTitle>
                <span className="sr-only">{action} </span>
                {user.name || 'Čeká na aktivaci'}
            </DialogTitle>
            <DialogDescription className="truncate">{user.email}</DialogDescription>
            <div className="mt-0.5 flex gap-1.5">
                <Badge variant="secondary">{ROLE_LABELS[user.role]}</Badge>
                <Badge variant={USER_STATUS_BADGE[user.status]}>
                    {USER_STATUS_LABELS[user.status]}
                </Badge>
            </div>
        </div>
    </DialogHeader>
)
