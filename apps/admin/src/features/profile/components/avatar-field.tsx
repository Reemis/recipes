'use client'

import { useRef, useState, type ChangeEvent } from 'react'

import { Crop, ImageUp, Trash2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'

import type { CropArea } from '@repo/files'

import { Button } from '@/components/ui/button'
import { UserAvatar } from '@/components/user-avatar'
import { CONTEXT_MIME_TYPES, formatBytes, MAX_UPLOAD_BYTES } from '@/lib/files/limits'

import { AvatarCropDialog, type AvatarSource } from './avatar-crop-dialog'

const AVATAR_ENDPOINT = '/api/profile/avatar'
const UNEXPECTED_ERROR = 'Fotku se nepodařilo uložit, zkuste to prosím znovu'

type AvatarFieldProps = {
    name: string
    email: string
    image: string | null
    /** Stávající fotka pro úpravu výřezu: náhled a uložený výřez. */
    current: { url: string; crop: CropArea | null } | null
}

/** Odpověď route `/api/profile/avatar`: chyba, nebo nic (obrázek obnoví `router.refresh`). */
const readError = async (response: Response) => {
    const body: unknown = await response.json().catch(() => null)

    return body && typeof body === 'object' && 'error' in body && typeof body.error === 'string'
        ? body.error
        : UNEXPECTED_ERROR
}

/**
 * Fotka profilu: nahrání s výřezem, úprava výřezu a odebrání. Soubor se odešle až s výřezem,
 * takže zrušený dialog na serveru nic nenechá.
 */
export const AvatarField = ({ name, email, image, current }: AvatarFieldProps) => {
    const router = useRouter()
    const inputRef = useRef<HTMLInputElement>(null)
    const [source, setSource] = useState<AvatarSource | null>(null)
    const [dialogOpen, setDialogOpen] = useState(false)
    const [pending, setPending] = useState(false)

    const handleUploadClick = () => inputRef.current?.click()

    const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0]

        // Stejný soubor jde vybrat znovu (jinak by se `change` nespustil).
        event.target.value = ''

        if (!file) {
            return
        }

        if (!CONTEXT_MIME_TYPES.avatar.includes(file.type)) {
            toast.error('Nahrajte fotku ve formátu JPG, PNG nebo WebP')

            return
        }

        if (file.size > MAX_UPLOAD_BYTES) {
            toast.error(`Fotka je příliš velká, nejvýš ${formatBytes(MAX_UPLOAD_BYTES)}`)

            return
        }

        setSource({ url: URL.createObjectURL(file), file, crop: null })
        setDialogOpen(true)
    }

    const handleCropClick = () => {
        if (current) {
            setSource({ url: current.url, file: null, crop: current.crop })
            setDialogOpen(true)
        }
    }

    const handleSave = async (crop: CropArea) => {
        const body = new FormData()

        body.append('crop', JSON.stringify(crop))

        if (source?.file) {
            body.append('file', source.file)
        }

        setPending(true)

        const response = await fetch(AVATAR_ENDPOINT, { method: 'POST', body }).catch(() => null)

        setPending(false)

        if (!response?.ok) {
            toast.error(response ? await readError(response) : UNEXPECTED_ERROR)

            return
        }

        toast.success('Fotka uložena')
        setDialogOpen(false)
        router.refresh()
    }

    const handleRemove = async () => {
        setPending(true)

        const response = await fetch(AVATAR_ENDPOINT, { method: 'DELETE' }).catch(() => null)

        setPending(false)

        if (!response?.ok) {
            toast.error(response ? await readError(response) : UNEXPECTED_ERROR)

            return
        }

        toast.success('Fotka odebrána')
        router.refresh()
    }

    // Náhled vybraného souboru je adresa v paměti prohlížeče, po zavření se uvolní.
    const handleDialogClosed = () => {
        if (source?.file) {
            URL.revokeObjectURL(source.url)
        }

        setSource(null)
    }

    return (
        <div className="flex items-center gap-4">
            <UserAvatar name={name} email={email} image={image} size="lg" />

            <div className="flex min-w-0 flex-col gap-2">
                <div className="flex flex-wrap gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={handleUploadClick}
                        disabled={pending}
                    >
                        <ImageUp />
                        {image ? 'Změnit fotku' : 'Nahrát fotku'}
                    </Button>
                    {current ? (
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleCropClick}
                            disabled={pending}
                        >
                            <Crop />
                            Upravit výřez
                        </Button>
                    ) : (
                        ''
                    )}
                    {image ? (
                        <Button variant="ghost" size="sm" onClick={handleRemove} disabled={pending}>
                            <Trash2 />
                            Odebrat
                        </Button>
                    ) : (
                        ''
                    )}
                </div>
                <p className="text-xs text-muted-foreground">
                    JPG, PNG nebo WebP, nejvýš {formatBytes(MAX_UPLOAD_BYTES)}.
                </p>
            </div>

            <input
                ref={inputRef}
                type="file"
                accept={CONTEXT_MIME_TYPES.avatar.join(',')}
                onChange={handleFileChange}
                className="sr-only"
                tabIndex={-1}
                aria-hidden
            />

            <AvatarCropDialog
                open={dialogOpen}
                source={source}
                pending={pending}
                onSave={handleSave}
                onOpenChange={setDialogOpen}
                onClosed={handleDialogClosed}
            />
        </div>
    )
}
