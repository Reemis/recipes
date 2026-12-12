'use client'

import { useState } from 'react'

import {
    KeyRound,
    Link,
    Mail,
    MoreHorizontal,
    Pencil,
    ShieldCheck,
    Trash2,
    UserMinus,
    UserPlus,
} from 'lucide-react'
import { useAction } from 'next-safe-action/hooks'
import { toast } from 'sonner'

import type { users } from '@repo/data-access'

import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
    createInvitationLinkAction,
    createPasswordResetLinkAction,
    deactivateUserAction,
    deleteInvitationAction,
    reactivateUserAction,
    resendInvitationAction,
} from '@/features/users/actions'

import { InvitationRoleDialog } from './invitation-role-dialog'
import { LinkRevealDialog, type RevealedLink } from './link-reveal-dialog'
import { UserEditDialog } from './user-edit-dialog'

type Confirm = 'deactivate' | 'deleteInvitation' | null

type UserActionsProps = {
    user: users.UserAdminListItem
    isCurrentUser: boolean
    canUpdate: boolean
    canDelete: boolean
    canInvite: boolean
}

const showError = ({ error }: { error: { serverError?: string } }) => {
    toast.error(error.serverError ?? 'Akce se nezdařila')
}

export const UserActions = ({
    user,
    isCurrentUser,
    canUpdate,
    canDelete,
    canInvite,
}: UserActionsProps) => {
    const [editOpen, setEditOpen] = useState(false)
    const [roleOpen, setRoleOpen] = useState(false)
    const [confirm, setConfirm] = useState<Confirm>(null)
    const [revealedLink, setRevealedLink] = useState<RevealedLink | null>(null)

    const closeConfirm = () => setConfirm(null)

    const deactivate = useAction(deactivateUserAction, {
        onSuccess: () => {
            toast.success('Uživatel deaktivován')
            closeConfirm()
        },
        onError: showError,
    })
    const reactivate = useAction(reactivateUserAction, {
        onSuccess: () => toast.success('Uživatel znovu aktivován'),
        onError: showError,
    })
    const passwordResetLink = useAction(createPasswordResetLinkAction, {
        onSuccess: ({ data }) => setRevealedLink(data),
        onError: showError,
    })
    const invitationLink = useAction(createInvitationLinkAction, {
        onSuccess: ({ data }) => setRevealedLink(data),
        onError: showError,
    })
    const resendInvitation = useAction(resendInvitationAction, {
        onSuccess: () => toast.success('Pozvánka znovu odeslána'),
        onError: showError,
    })
    const deleteInvitation = useAction(deleteInvitationAction, {
        onSuccess: () => {
            toast.success('Pozvánka smazána')
            closeConfirm()
        },
        onError: showError,
    })

    const isInvitation = user.invitationId !== null
    const isDeactivated = user.status === 'deactivated'
    const name = user.name || user.email

    const handleEdit = () => setEditOpen(true)
    const handleReactivate = () => reactivate.execute({ userId: user.id })
    const handleDeactivateClick = () => setConfirm('deactivate')
    const handlePasswordResetLink = () => passwordResetLink.execute({ userId: user.id })
    const handleRoleClick = () => setRoleOpen(true)
    const handleLinkClose = () => setRevealedLink(null)
    const handleDeleteInvitationClick = () => setConfirm('deleteInvitation')

    const handleResend = () => {
        if (user.invitationId) {
            resendInvitation.execute({ invitationId: user.invitationId })
        }
    }

    const handleInvitationLink = () => {
        if (user.invitationId) {
            invitationLink.execute({ invitationId: user.invitationId })
        }
    }

    const handleConfirm = () => {
        if (confirm === 'deactivate') {
            deactivate.execute({ userId: user.id })
        } else if (confirm === 'deleteInvitation' && user.invitationId) {
            deleteInvitation.execute({ invitationId: user.invitationId })
        }
    }

    const confirmTexts = {
        deactivate: {
            title: 'Deaktivovat uživatele?',
            description: `${name} se nebude moci přihlásit a jeho aktivní přihlášení se ukončí. Znovu aktivovat ho jde kdykoliv.`,
            action: 'Deaktivovat',
        },
        deleteInvitation: {
            title: 'Smazat pozvánku?',
            description: `Odkaz z pozvánky pro ${user.email} přestane platit.`,
            action: 'Smazat',
        },
    }

    const isConfirmPending = deactivate.isPending || deleteInvitation.isPending

    if (isInvitation ? !canInvite : !canUpdate) {
        return ''
    }

    return (
        <>
            <DropdownMenu>
                <DropdownMenuTrigger
                    render={<Button variant="ghost" size="icon-sm" aria-label="Akce" />}
                >
                    <MoreHorizontal />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="min-w-52">
                    {isInvitation ? (
                        <>
                            <DropdownMenuItem
                                onClick={handleResend}
                                disabled={resendInvitation.isPending}
                            >
                                <Mail />
                                {resendInvitation.isPending ? 'Odesílání…' : 'Znovu odeslat'}
                            </DropdownMenuItem>
                            <DropdownMenuItem
                                onClick={handleInvitationLink}
                                disabled={invitationLink.isPending}
                            >
                                <Link />
                                {invitationLink.isPending ? 'Generování…' : 'Odkaz na aktivaci'}
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={handleRoleClick}>
                                <ShieldCheck />
                                Změnit roli
                            </DropdownMenuItem>
                            {canDelete ? (
                                <>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                        variant="destructive"
                                        onClick={handleDeleteInvitationClick}
                                    >
                                        <Trash2 />
                                        Smazat pozvánku
                                    </DropdownMenuItem>
                                </>
                            ) : (
                                ''
                            )}
                        </>
                    ) : (
                        <>
                            {canUpdate && !isDeactivated ? (
                                <DropdownMenuItem onClick={handleEdit}>
                                    <Pencil />
                                    Upravit
                                </DropdownMenuItem>
                            ) : (
                                ''
                            )}
                            {canUpdate && !isDeactivated && !isCurrentUser ? (
                                <DropdownMenuItem
                                    onClick={handlePasswordResetLink}
                                    disabled={passwordResetLink.isPending}
                                >
                                    <KeyRound />
                                    {passwordResetLink.isPending
                                        ? 'Generování…'
                                        : 'Odkaz pro obnovu hesla'}
                                </DropdownMenuItem>
                            ) : (
                                ''
                            )}
                            {canUpdate && isDeactivated ? (
                                <DropdownMenuItem
                                    onClick={handleReactivate}
                                    disabled={reactivate.isPending}
                                >
                                    <UserPlus />
                                    Znovu aktivovat
                                </DropdownMenuItem>
                            ) : (
                                ''
                            )}
                            {canUpdate && !isDeactivated && !isCurrentUser ? (
                                <>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                        variant="destructive"
                                        onClick={handleDeactivateClick}
                                    >
                                        <UserMinus />
                                        Deaktivovat
                                    </DropdownMenuItem>
                                </>
                            ) : (
                                ''
                            )}
                        </>
                    )}
                </DropdownMenuContent>
            </DropdownMenu>

            {editOpen ? (
                <UserEditDialog
                    user={user}
                    isCurrentUser={isCurrentUser}
                    open={editOpen}
                    onOpenChange={setEditOpen}
                />
            ) : (
                ''
            )}

            {roleOpen && user.invitationId ? (
                <InvitationRoleDialog
                    invitationId={user.invitationId}
                    email={user.email}
                    role={user.role}
                    open={roleOpen}
                    onOpenChange={setRoleOpen}
                />
            ) : (
                ''
            )}

            <LinkRevealDialog
                link={revealedLink}
                title={isInvitation ? 'Odkaz na aktivaci účtu' : 'Odkaz pro obnovu hesla'}
                description={
                    isInvitation
                        ? `Pošli odkaz na ${user.email} jinou cestou než e-mailem. Odkaz z dřív odeslané pozvánky přestal platit.`
                        : `Pošli odkaz uživateli ${name}. Po nastavení nového hesla se odhlásí ze všech zařízení.`
                }
                onClose={handleLinkClose}
            />

            <AlertDialog open={confirm !== null} onOpenChange={closeConfirm}>
                <AlertDialogContent>
                    {confirm ? (
                        <>
                            <AlertDialogHeader>
                                <AlertDialogTitle>{confirmTexts[confirm].title}</AlertDialogTitle>
                                <AlertDialogDescription>
                                    {confirmTexts[confirm].description}
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Zrušit</AlertDialogCancel>
                                <AlertDialogAction
                                    variant="destructive"
                                    onClick={handleConfirm}
                                    disabled={isConfirmPending}
                                >
                                    {confirmTexts[confirm].action}
                                </AlertDialogAction>
                            </AlertDialogFooter>
                        </>
                    ) : (
                        ''
                    )}
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}
