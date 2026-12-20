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

import { StatusLabel } from '@/components/status-label'
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogBody,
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

type Confirm = 'deactivate' | 'deleteInvitation'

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
    // Typ potvrzení a odkaz zůstávají i po zavření, aby obsah nezmizel během animace.
    const [confirm, setConfirm] = useState<Confirm>('deactivate')
    const [confirmOpen, setConfirmOpen] = useState(false)
    const [revealedLink, setRevealedLink] = useState<RevealedLink | null>(null)
    const [linkOpen, setLinkOpen] = useState(false)

    const closeConfirm = () => setConfirmOpen(false)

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
    const handleDeactivateClick = () => {
        setConfirm('deactivate')
        setConfirmOpen(true)
    }
    const handleRoleClick = () => setRoleOpen(true)
    const handleLinkClick = () => setLinkOpen(true)
    const handleLinkClose = () => setLinkOpen(false)
    const handleLinkClosed = () => setRevealedLink(null)
    const handleDeleteInvitationClick = () => {
        setConfirm('deleteInvitation')
        setConfirmOpen(true)
    }

    const handleResend = () => {
        if (user.invitationId) {
            resendInvitation.execute({ invitationId: user.invitationId })
        }
    }

    // Nový odkaz zruší starší, proto vzniká až potvrzením v dialogu, ne kliknutím v nabídce.
    const handleCreateLink = () => {
        if (user.invitationId) {
            invitationLink.execute({ invitationId: user.invitationId })
        } else {
            passwordResetLink.execute({ userId: user.id })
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
            action: { idle: 'Deaktivovat', busy: 'Deaktivace…' },
        },
        deleteInvitation: {
            title: 'Smazat pozvánku?',
            description: `Odkaz z pozvánky pro ${user.email} přestane platit.`,
            action: { idle: 'Smazat', busy: 'Mazání…' },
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
                    render={
                        <Button variant="ghost" size="icon-sm" aria-label={`Akce pro ${name}`} />
                    }
                >
                    <MoreHorizontal />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-auto min-w-44">
                    {isInvitation ? (
                        <>
                            <DropdownMenuItem
                                onClick={handleResend}
                                disabled={resendInvitation.isPending}
                            >
                                <Mail />
                                {resendInvitation.isPending ? 'Odesílání…' : 'Znovu odeslat'}
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={handleLinkClick}>
                                <Link />
                                Odkaz na aktivaci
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
                                <DropdownMenuItem onClick={handleLinkClick}>
                                    <KeyRound />
                                    Odkaz pro obnovu hesla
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

            <UserEditDialog
                user={user}
                isCurrentUser={isCurrentUser}
                open={editOpen}
                onOpenChange={setEditOpen}
            />

            {user.invitationId ? (
                <InvitationRoleDialog
                    invitationId={user.invitationId}
                    invitation={user}
                    open={roleOpen}
                    onOpenChange={setRoleOpen}
                />
            ) : (
                ''
            )}

            <LinkRevealDialog
                open={linkOpen}
                link={revealedLink}
                pending={invitationLink.isPending || passwordResetLink.isPending}
                title={isInvitation ? 'Odkaz na aktivaci účtu' : 'Odkaz pro obnovu hesla'}
                intro={
                    isInvitation
                        ? `Vytvořte odkaz pro ${user.email} a pošlete ho jinou cestou než e-mailem.`
                        : `Vytvořte odkaz, kterým si ${name} nastaví nové heslo, a pošlete ho jinou cestou než e-mailem.`
                }
                warning={
                    isInvitation
                        ? 'Odkaz z e-mailu s pozvánkou tím přestane platit. Pozvánka může mít jen jeden platný odkaz.'
                        : 'Dřív vytvořené odkazy pro obnovu hesla tím přestanou platit.'
                }
                description={
                    isInvitation
                        ? `Pošlete odkaz na ${user.email} jinou cestou než e-mailem.`
                        : `Pošlete odkaz uživateli ${name}. Po nastavení nového hesla se odhlásí ze všech zařízení.`
                }
                onCreate={handleCreateLink}
                onClose={handleLinkClose}
                onClosed={handleLinkClosed}
            />

            <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>{confirmTexts[confirm].title}</AlertDialogTitle>
                    </AlertDialogHeader>
                    <AlertDialogBody>
                        <AlertDialogDescription>
                            {confirmTexts[confirm].description}
                        </AlertDialogDescription>
                    </AlertDialogBody>
                    <AlertDialogFooter>
                        <AlertDialogCancel size="sm">Zrušit</AlertDialogCancel>
                        <AlertDialogAction
                            size="sm"
                            variant="destructive"
                            onClick={handleConfirm}
                            disabled={isConfirmPending}
                        >
                            <StatusLabel
                                status={isConfirmPending ? 'busy' : 'idle'}
                                busyStatus="busy"
                                labels={confirmTexts[confirm].action}
                            />
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}
