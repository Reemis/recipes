'use client'

import { useState } from 'react'

import { Check, ChevronDown, ChevronUp, Clock, Copy, TriangleAlert } from 'lucide-react'
import { toast } from 'sonner'

import { StatusLabel } from '@/components/status-label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
    Dialog,
    DialogBody,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { siteDate } from '@/lib/date'

const COPIED_RESET_MS = 2000
const TOKEN_EDGE = 6

export type RevealedLink = {
    url: string
    expiresAt: Date
}

type LinkRevealDialogProps = {
    open: boolean
    /** `null` = odkaz ještě nevznikl, dialog nabízí jeho vytvoření. */
    link: RevealedLink | null
    pending: boolean
    title: string
    /** Text před vytvořením odkazu. */
    intro: string
    /** Co vytvoření odkazu zruší (starší odkazy). */
    warning: string
    /** Text u hotového odkazu. */
    description: string
    onCreate: () => void
    onClose: () => void
    /** Po doběhnutí animace zavření: rodič může zahodit odkaz. */
    onClosed: () => void
}

/**
 * Odkaz bez protokolu, token zkrácený uprostřed (`admin.cz/activate?token=a529bb…4df506`).
 * Začátek i konec zůstanou vidět, podle nich jde odkaz poznat.
 */
const shortenLink = (url: string) => {
    const { host, pathname, searchParams } = new URL(url)
    const token = searchParams.get('token') ?? ''

    return `${host}${pathname}?token=${token.slice(0, TOKEN_EDGE)}…${token.slice(-TOKEN_EDGE)}`
}

/**
 * Odkaz (aktivace pozvánky, obnova hesla) ke zkopírování a předání jinou cestou než e-mailem.
 * Nový odkaz zruší starší, proto vzniká až potvrzením v dialogu.
 */
export const LinkRevealDialog = ({
    open,
    link,
    pending,
    title,
    intro,
    warning,
    description,
    onCreate,
    onClose,
    onClosed,
}: LinkRevealDialogProps) => {
    const [copied, setCopied] = useState(false)
    const [expanded, setExpanded] = useState(false)

    const handleOpenChange = (isOpen: boolean) => {
        if (!isOpen) {
            onClose()
        }
    }

    // Až po doběhnutí animace zavření, jinak by se během ní obsah přepsal.
    const handleOpenChangeComplete = (isOpen: boolean) => {
        if (!isOpen) {
            setCopied(false)
            setExpanded(false)
            onClosed()
        }
    }

    const handleExpand = () => setExpanded(true)
    const handleCollapse = () => setExpanded(false)

    const handleCopy = async () => {
        if (!link) {
            return
        }

        await navigator.clipboard.writeText(link.url).then(
            () => {
                setCopied(true)
                window.setTimeout(() => setCopied(false), COPIED_RESET_MS)
            },
            () => {
                // Bez přístupu ke schránce aspoň ukázat celý odkaz k ručnímu zkopírování.
                setExpanded(true)
                toast.error('Odkaz se nepodařilo zkopírovat, označte ho a zkopírujte ručně')
            },
        )
    }

    return (
        <Dialog
            open={open}
            onOpenChange={handleOpenChange}
            onOpenChangeComplete={handleOpenChangeComplete}
        >
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                </DialogHeader>

                {link ? (
                    <DialogBody className="gap-3">
                        <DialogDescription>{description}</DialogDescription>

                        {expanded ? (
                            <div className="flex items-start gap-2 rounded-md border bg-muted/50 py-2 pr-1.5 pl-3">
                                {/* `select-all`: jedno kliknutí označí celý odkaz. */}
                                <p className="min-w-0 flex-1 font-mono text-xs leading-5 break-all select-all">
                                    {link.url}
                                </p>
                                <Button
                                    variant="ghost"
                                    size="icon-xs"
                                    onClick={handleCollapse}
                                    aria-expanded
                                    aria-label="Zkrátit odkaz"
                                >
                                    <ChevronUp />
                                </Button>
                            </div>
                        ) : (
                            <button
                                type="button"
                                onClick={handleExpand}
                                aria-expanded={false}
                                aria-label={`Zobrazit celý odkaz ${shortenLink(link.url)}`}
                                className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md border bg-muted/50 px-3 py-2 font-mono text-xs leading-5 transition-colors hover:bg-muted"
                            >
                                {shortenLink(link.url)}
                                <ChevronDown
                                    className="size-3.5 shrink-0 text-muted-foreground"
                                    aria-hidden
                                />
                            </button>
                        )}

                        {/* Zaměření po vytvoření odkazu: kopírování jde rovnou Enterem. */}
                        <Button
                            autoFocus
                            onClick={handleCopy}
                            className={
                                copied
                                    ? 'bg-success-bg text-success-text hover:bg-success-bg'
                                    : undefined
                            }
                        >
                            {copied ? <Check /> : <Copy />}
                            {copied ? 'Zkopírováno' : 'Zkopírovat odkaz'}
                        </Button>

                        <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                            <Clock className="size-3.5 shrink-0" aria-hidden />
                            Platí do {siteDate.formatDateTime(link.expiresAt)}
                        </p>

                        <p className="sr-only" aria-live="polite">
                            {copied ? 'Odkaz zkopírován do schránky' : ''}
                        </p>
                    </DialogBody>
                ) : (
                    <>
                        <DialogBody>
                            <DialogDescription>{intro}</DialogDescription>
                            <Alert variant="warning">
                                <TriangleAlert />
                                <AlertDescription>{warning}</AlertDescription>
                            </Alert>
                        </DialogBody>
                        <DialogFooter>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={onClose}
                                disabled={pending}
                            >
                                Zrušit
                            </Button>
                            <Button size="sm" onClick={onCreate} disabled={pending}>
                                <StatusLabel
                                    status={pending ? 'busy' : 'idle'}
                                    busyStatus="busy"
                                    labels={{ idle: 'Vytvořit nový odkaz', busy: 'Vytváření…' }}
                                />
                            </Button>
                        </DialogFooter>
                    </>
                )}
            </DialogContent>
        </Dialog>
    )
}
