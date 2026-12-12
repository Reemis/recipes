'use client'

import { useState, type ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { siteDate } from '@/lib/date'

export type RevealedLink = {
    url: string
    expiresAt: Date
}

type LinkRevealDialogProps = {
    open: boolean
    /** Zůstává i po zavření, aby obsah nezmizel během animace. */
    link: RevealedLink | null
    title: string
    description: ReactNode
    onClose: () => void
}

/** Odkaz (aktivace pozvánky, obnova hesla) ke zkopírování a předání jinou cestou než e-mailem. */
export const LinkRevealDialog = ({
    open,
    link,
    title,
    description,
    onClose,
}: LinkRevealDialogProps) => {
    const [copied, setCopied] = useState(false)

    const handleOpenChange = (open: boolean) => {
        if (!open) {
            setCopied(false)
            onClose()
        }
    }

    const handleClose = () => handleOpenChange(false)

    const handleCopy = async () => {
        if (!link) {
            return
        }

        // Bez oprávnění ke schránce zůstane odkaz označitelný ručně (`select-all`).
        await navigator.clipboard.writeText(link.url).then(
            () => setCopied(true),
            () => {},
        )
    }

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription>{description}</DialogDescription>
                </DialogHeader>

                {link ? (
                    <div className="flex flex-col gap-2">
                        <div className="rounded-md border bg-muted/50 px-3 py-2 text-xs break-all select-all">
                            {link.url}
                        </div>
                        <p className="text-sm text-muted-foreground">
                            Platí do {siteDate.formatDateTime(link.expiresAt)}.
                        </p>
                    </div>
                ) : (
                    ''
                )}

                <DialogFooter>
                    <Button variant="outline" size="sm" onClick={handleCopy}>
                        {copied ? 'Zkopírováno' : 'Kopírovat'}
                    </Button>
                    <Button size="sm" onClick={handleClose}>
                        Hotovo
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
