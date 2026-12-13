'use client'

import { useState } from 'react'

import { ZoomIn, ZoomOut } from 'lucide-react'
import Cropper, { type Area, type Point } from 'react-easy-crop'

import type { CropArea } from '@repo/files'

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
import { Slider } from '@/components/ui/slider'

const MIN_ZOOM = 1
const MAX_ZOOM = 3

export type AvatarSource = {
    url: string
    /** Nová fotka k nahrání, `null` = jen nový výřez stávající fotky. */
    file: File | null
    /** Uložený výřez stávající fotky, dialog s ním začne. */
    crop: CropArea | null
}

type AvatarCropDialogProps = {
    open: boolean
    source: AvatarSource | null
    pending: boolean
    onSave: (crop: CropArea) => void
    onOpenChange: (open: boolean) => void
    onClosed: () => void
}

/** Výřez v celých procentech, jak ho čte server (`crop_x_y_w_h` v adrese varianty). */
const toCropArea = (area: Area): CropArea => ({
    x: Math.round(area.x),
    y: Math.round(area.y),
    width: Math.max(1, Math.round(area.width)),
    height: Math.max(1, Math.round(area.height)),
})

export const AvatarCropDialog = ({
    open,
    source,
    pending,
    onSave,
    onOpenChange,
    onClosed,
}: AvatarCropDialogProps) => {
    const [position, setPosition] = useState<Point>({ x: 0, y: 0 })
    const [zoom, setZoom] = useState(MIN_ZOOM)
    const [area, setArea] = useState<Area | null>(null)

    const handleCropComplete = (croppedArea: Area) => setArea(croppedArea)
    const handleZoomSlider = (value: number | readonly number[]) =>
        setZoom(typeof value === 'number' ? value : (value[0] ?? MIN_ZOOM))

    const handleCancel = () => onOpenChange(false)

    const handleSave = () => {
        if (area) {
            onSave(toCropArea(area))
        }
    }

    // Až po doběhnutí animace zavření, jinak by se během ní obrázek posunul.
    const handleOpenChangeComplete = (isOpen: boolean) => {
        if (!isOpen) {
            setPosition({ x: 0, y: 0 })
            setZoom(MIN_ZOOM)
            setArea(null)
            onClosed()
        }
    }

    return (
        <Dialog
            open={open}
            onOpenChange={onOpenChange}
            onOpenChangeComplete={handleOpenChangeComplete}
        >
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Upravit fotku</DialogTitle>
                </DialogHeader>

                <DialogBody>
                    <DialogDescription>
                        Posuňte fotku tak, aby byla ve čtverci vidět vaše tvář.
                    </DialogDescription>

                    <div className="relative h-72 overflow-hidden rounded-md bg-muted">
                        {source ? (
                            <Cropper
                                image={source.url}
                                crop={position}
                                zoom={zoom}
                                minZoom={MIN_ZOOM}
                                maxZoom={MAX_ZOOM}
                                aspect={1}
                                showGrid={false}
                                initialCroppedAreaPercentages={source.crop ?? undefined}
                                onCropChange={setPosition}
                                onZoomChange={setZoom}
                                onCropComplete={handleCropComplete}
                            />
                        ) : (
                            ''
                        )}
                    </div>

                    <div className="flex items-center gap-3">
                        <ZoomOut className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                        <Slider
                            value={[zoom]}
                            min={MIN_ZOOM}
                            max={MAX_ZOOM}
                            step={0.01}
                            onValueChange={handleZoomSlider}
                            aria-label="Přiblížení"
                        />
                        <ZoomIn className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                    </div>
                </DialogBody>

                <DialogFooter>
                    <Button variant="outline" size="sm" onClick={handleCancel} disabled={pending}>
                        Zrušit
                    </Button>
                    <Button size="sm" onClick={handleSave} disabled={pending || !area}>
                        {pending ? 'Ukládání…' : 'Uložit'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
