'use client'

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

type DeleteDialogProps = {
    open: boolean
    title: string
    description: string
    pending: boolean
    onConfirm: () => void
    onOpenChange: (open: boolean) => void
}

/** Potvrzení nevratného smazání. */
export const DeleteDialog = ({
    open,
    title,
    description,
    pending,
    onConfirm,
    onOpenChange,
}: DeleteDialogProps) => (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>{title}</AlertDialogTitle>
            </AlertDialogHeader>
            <AlertDialogBody>
                <AlertDialogDescription>{description}</AlertDialogDescription>
            </AlertDialogBody>
            <AlertDialogFooter>
                <AlertDialogCancel size="sm">Zrušit</AlertDialogCancel>
                <AlertDialogAction
                    size="sm"
                    variant="destructive"
                    onClick={onConfirm}
                    disabled={pending}
                >
                    <StatusLabel
                        status={pending ? 'busy' : 'idle'}
                        busyStatus="busy"
                        labels={{ idle: 'Smazat', busy: 'Mazání…' }}
                    />
                </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
    </AlertDialog>
)
