'use client'

import { useRef, useState, type ChangeEvent } from 'react'

import { useRouter } from 'next/navigation'
import { toast } from 'sonner'

import type { CropArea } from '@repo/files'

import { Button } from '@/components/ui/button'
import { UserAvatar } from '@/components/user-avatar'
import { CONTEXT_MIME_TYPES, formatBytes, MAX_UPLOAD_BYTES } from '@/lib/files/limits'
import { urls } from '@/lib/urls'

import { AvatarCropDialog, type AvatarSource } from './avatar-crop-dialog'
import { SettingsRow } from './settings'

/** Delší strana náhledu v dialogu výřezu: plocha má nejvýš 520 px, víc nevyužije ani 2× displej. */
const PREVIEW_MAX_SIZE = 2048
const UNEXPECTED_ERROR = 'Fotku se nepodařilo uložit, zkuste to prosím znovu'

type AvatarFieldProps = {
    name: string
    email: string
    image: string | null
    /** Stávající fotka pro úpravu výřezu: náhled, uložený výřez a rozměry originálu. */
    current: Pick<AvatarSource, 'url' | 'crop' | 'dimensions'> | null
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

    // Z tlačítka i přetažením do otevřeného dialogu, ten pak ukáže novou fotku.
    const selectFile = async (file: File) => {
        if (!CONTEXT_MIME_TYPES.avatar.some(type => type === file.type)) {
            toast.error('Nahrajte fotku ve formátu JPG, PNG nebo WebP')

            return
        }

        if (file.size > MAX_UPLOAD_BYTES) {
            toast.error(`Fotka je příliš velká, nejvýš ${formatBytes(MAX_UPLOAD_BYTES)}`)

            return
        }

        let url = URL.createObjectURL(file)
        const image = new Image()

        image.src = url

        // Poškozený soubor odhalí až dekódování. Rozměry jsou po otočení podle EXIF, jako na serveru.
        const decoded = await image.decode().then(
            () => true,
            () => false,
        )

        if (!decoded) {
            URL.revokeObjectURL(url)
            toast.error('Fotku se nepodařilo načíst')

            return
        }

        const dimensions = { width: image.naturalWidth, height: image.naturalHeight }
        const scale = PREVIEW_MAX_SIZE / Math.max(dimensions.width, dimensions.height)

        // Dialogu stačí zmenšenina: posun a přiblížení plné fotky z mobilu (až 50 Mpx) je pomalé
        // a iOS Safari má na velké obrázky paměťový limit. Výřez je v procentech, server ho
        // použije na originál.
        if (scale < 1) {
            const canvas = document.createElement('canvas')

            canvas.width = Math.round(dimensions.width * scale)
            canvas.height = Math.round(dimensions.height * scale)
            canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height)

            const preview = await new Promise<Blob | null>(resolve =>
                canvas.toBlob(resolve, 'image/webp', 0.9),
            )

            if (preview) {
                URL.revokeObjectURL(url)
                url = URL.createObjectURL(preview)
            }
        }

        if (source?.file) {
            URL.revokeObjectURL(source.url)
        }

        setSource({ url, file, crop: null, dimensions })
        setDialogOpen(true)
    }

    const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0]

        // Stejný soubor jde vybrat znovu (jinak by se `change` nespustil).
        event.target.value = ''

        if (file) {
            void selectFile(file)
        }
    }

    const handleCropClick = () => {
        if (current) {
            setSource({ ...current, file: null })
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

        const response = await fetch(urls.profileAvatarApi(), { method: 'POST', body }).catch(
            () => null,
        )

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

        const response = await fetch(urls.profileAvatarApi(), { method: 'DELETE' }).catch(
            () => null,
        )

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
        <>
            <SettingsRow
                media={<UserAvatar name={name} email={email} image={image} size="lg" />}
                title="Fotka"
                description={`JPG, PNG nebo WebP, nejvýš ${formatBytes(MAX_UPLOAD_BYTES)}.`}
                actions={
                    <>
                        {image ? (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={handleRemove}
                                disabled={pending}
                            >
                                Odebrat
                            </Button>
                        ) : (
                            ''
                        )}
                        {current ? (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={handleCropClick}
                                disabled={pending}
                            >
                                Upravit výřez
                            </Button>
                        ) : (
                            ''
                        )}
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleUploadClick}
                            disabled={pending}
                        >
                            {image ? 'Změnit' : 'Nahrát'}
                        </Button>
                        <input
                            ref={inputRef}
                            type="file"
                            accept={CONTEXT_MIME_TYPES.avatar.join(',')}
                            onChange={handleFileChange}
                            className="sr-only"
                            tabIndex={-1}
                            aria-hidden
                        />
                    </>
                }
            />

            <AvatarCropDialog
                open={dialogOpen}
                source={source}
                pending={pending}
                onSave={handleSave}
                onPickFile={handleUploadClick}
                onFileDrop={selectFile}
                onOpenChange={setDialogOpen}
                onClosed={handleDialogClosed}
            />
        </>
    )
}
