'use client'

import { useState, type CSSProperties, type DragEvent } from 'react'

import {
    ImageUp,
    LoaderCircle,
    Maximize,
    RotateCcw,
    TriangleAlert,
    ZoomIn,
    ZoomOut,
} from 'lucide-react'
import Cropper, { type MediaSize, type Point, type Size } from 'react-easy-crop'

import type { CropArea } from '@repo/files'
import { useDelayedBusy } from '@repo/hooks'

import { Button } from '@/components/ui/button'
import {
    Dialog,
    DialogBody,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { Slider } from '@/components/ui/slider'
import { AVATAR_SIZE } from '@/lib/files/limits'
import { cn } from '@/lib/utils'

const MAX_ZOOM = 3
const ZOOM_STEP = 1.2
const CENTER: Point = { x: 0, y: 0 }

// Rámeček i šachovnice pod ním mají stejný čtverec uprostřed plochy. Cropper bere čtverec jako
// svůj kontejner, takže výřez je při přiblížení 1 přesně kratší strana fotky.
const FRAME_BOX: CSSProperties = {
    position: 'absolute',
    inset: 'auto',
    top: '50%',
    left: '50%',
    width: 'min(18.75rem, calc(100% - 3rem))',
    height: 'auto',
    aspectRatio: '1',
    // Bez toho by obrázek na výšku čtverec natáhl (automatická minimální výška podle obsahu)
    // a cropper by donekonečna přepínal mezi `horizontal-cover` a `vertical-cover`.
    minHeight: 0,
    transform: 'translate(-50%, -50%)',
}
const CHECKER: CSSProperties = {
    ...FRAME_BOX,
    borderRadius: '27%',
    background: 'repeating-conic-gradient(#3f3f46 0 25%, #52525b 0 50%) 0 0 / 1rem 1rem',
}
const CROPPER_STYLE = {
    containerStyle: { ...FRAME_BOX, overflow: 'visible' },
    cropAreaStyle: {
        borderRadius: '27%',
        border: '2px solid rgb(255 255 255 / 0.9)',
        color: 'rgb(10 10 10 / 0.6)',
    },
}

const TOOL_BUTTON =
    'text-zinc-200 hover:bg-white/10 hover:text-white aria-pressed:bg-white/15 aria-pressed:text-white'

export type AvatarSource = {
    url: string
    /** Nová fotka k nahrání, `null` = jen nový výřez stávající fotky. */
    file: File | null
    /** Uložený výřez stávající fotky, dialog s ním začne. */
    crop: CropArea | null
    /** Rozměry originálu. U nové fotky `null`, vezmou se z načteného obrázku. */
    dimensions: Size | null
}

type AvatarCropDialogProps = {
    open: boolean
    source: AvatarSource | null
    pending: boolean
    onSave: (crop: CropArea) => void
    onPickFile: () => void
    onFileDrop: (file: File) => void
    onOpenChange: (open: boolean) => void
    onClosed: () => void
}

export const AvatarCropDialog = ({
    open,
    source,
    pending,
    onSave,
    onPickFile,
    onFileDrop,
    onOpenChange,
    onClosed,
}: AvatarCropDialogProps) => {
    const isBusyShown = useDelayedBusy(pending)
    const [loadedUrl, setLoadedUrl] = useState(source?.url)
    const [position, setPosition] = useState<Point>(CENTER)
    const [zoom, setZoom] = useState(1)
    const [natural, setNatural] = useState<Size | null>(null)
    const [frameSize, setFrameSize] = useState<number | null>(null)
    const [interacting, setInteracting] = useState(false)
    const [touched, setTouched] = useState(false)
    const [dragOver, setDragOver] = useState(false)

    // Jiná fotka (i vybraná uvnitř dialogu) začíná od výchozího výřezu.
    if (source?.url !== loadedUrl) {
        setLoadedUrl(source?.url)
        setPosition(CENTER)
        setZoom(1)
        setNatural(null)
        setTouched(false)
    }

    // Nejmenší přiblížení ukáže celou fotku, zbytek čtverce zůstane průhledný.
    const fitZoom = natural
        ? Math.min(natural.width, natural.height) / Math.max(natural.width, natural.height)
        : 1
    const fitted = fitZoom < 1 && zoom <= fitZoom + 0.001

    // Fotka při přiblížení 1 v pixelech plochy: kratší strana je přesně rámeček.
    const media =
        natural && frameSize
            ? {
                  width: (frameSize * natural.width) / Math.min(natural.width, natural.height),
                  height: (frameSize * natural.height) / Math.min(natural.width, natural.height),
              }
            : null

    // Výřez v procentech (jako `croppedArea` knihovny). Počítá se z polohy, ne z `onCropAreaChange`:
    // ten knihovna volá až po vykreslení, takže každý pohyb by dialog vykreslil dvakrát.
    const area =
        media && frameSize
            ? {
                  x:
                      (((media.width * zoom - frameSize) / 2 - position.x) / (media.width * zoom)) *
                      100,
                  y:
                      (((media.height * zoom - frameSize) / 2 - position.y) /
                          (media.height * zoom)) *
                      100,
                  width: (frameSize / (media.width * zoom)) * 100,
                  height: (frameSize / (media.height * zoom)) * 100,
              }
            : null

    const dimensions = source?.dimensions ?? natural
    const cropPixels = area && dimensions ? Math.round((area.width / 100) * dimensions.width) : null
    const lowQuality = cropPixels !== null && cropPixels < AVATAR_SIZE

    // Cropper bez omezení posunu (kvůli oddálení) by pustil fotku celou mimo rámeček. Fotka proto
    // musí rámeček buď pokrývat, nebo v něm celá ležet.
    const clampPosition = (point: Point, nextZoom: number): Point => {
        if (!media || !frameSize) {
            return point
        }

        const limitX = Math.abs(media.width * nextZoom - frameSize) / 2
        const limitY = Math.abs(media.height * nextZoom - frameSize) / 2

        return {
            x: Math.min(limitX, Math.max(-limitX, point.x)),
            y: Math.min(limitY, Math.max(-limitY, point.y)),
        }
    }

    const changeZoom = (value: number) => {
        const nextZoom = Math.min(MAX_ZOOM, Math.max(fitZoom, value))

        setZoom(nextZoom)
        setPosition(previous => clampPosition(previous, nextZoom))
    }

    const handleCropChange = (point: Point) => setPosition(clampPosition(point, zoom))
    const handleMediaLoaded = (media: MediaSize) =>
        setNatural({ width: media.naturalWidth, height: media.naturalHeight })
    const handleCropSizeChange = (size: Size) => setFrameSize(size.width)
    const handleInteractionStart = () => {
        setInteracting(true)
        setTouched(true)
    }
    const handleInteractionEnd = () => setInteracting(false)

    const handleZoomSlider = (value: number | readonly number[]) =>
        changeZoom(typeof value === 'number' ? value : (value[0] ?? 1))
    const handleZoomOut = () => changeZoom(zoom / ZOOM_STEP)
    const handleZoomIn = () => changeZoom(zoom * ZOOM_STEP)
    const handleReset = () => {
        setZoom(1)
        setPosition(CENTER)
    }
    const handleFitToggle = () => {
        setZoom(fitted ? 1 : fitZoom)
        setPosition(CENTER)
    }

    const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
        event.preventDefault()
        setDragOver(!pending)
    }
    const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
        if (!(
            event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)
        )) {
            setDragOver(false)
        }
    }
    const handleDrop = (event: DragEvent<HTMLDivElement>) => {
        event.preventDefault()
        setDragOver(false)

        const file = event.dataTransfer.files[0]

        if (file && !pending) {
            onFileDrop(file)
        }
    }

    const handleCancel = () => onOpenChange(false)

    // Server čte výřez v celých procentech. Pravý a dolní okraj se zaokrouhlují samostatně, aby
    // výřez k okraji fotky nepřesáhl na 101 % (to by server bral jako oddálení).
    const handleSave = () => {
        if (area) {
            const x = Math.round(area.x)
            const y = Math.round(area.y)

            onSave({
                x,
                y,
                width: Math.max(1, Math.round(area.x + area.width) - x),
                height: Math.max(1, Math.round(area.y + area.height) - y),
            })
        }
    }

    // Až po doběhnutí animace zavření, jinak by se během ní obrázek posunul.
    const handleOpenChangeComplete = (isOpen: boolean) => {
        if (!isOpen) {
            onClosed()
        }
    }

    return (
        <Dialog
            open={open}
            onOpenChange={onOpenChange}
            onOpenChangeComplete={handleOpenChangeComplete}
        >
            {/* Bez zvětšovací animace: cropper měří plochu přes getBoundingClientRect a během
                zvětšení by si zapamatoval menší rozměr (známá past knihovny). */}
            <DialogContent className="data-open:zoom-in-100! data-closed:zoom-out-100! sm:max-w-130">
                <DialogHeader>
                    <DialogTitle>Upravit fotku</DialogTitle>
                </DialogHeader>

                <DialogBody className="gap-0 p-0">
                    <div
                        className="relative h-110 overflow-hidden bg-neutral-950"
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onDrop={handleDrop}
                    >
                        <div style={CHECKER} aria-hidden />
                        {source ? (
                            <Cropper
                                image={source.url}
                                crop={position}
                                zoom={zoom}
                                minZoom={fitZoom}
                                maxZoom={MAX_ZOOM}
                                aspect={1}
                                objectFit="cover"
                                restrictPosition={false}
                                showGrid={interacting}
                                style={CROPPER_STYLE}
                                initialCroppedAreaPercentages={source.crop ?? undefined}
                                onCropChange={handleCropChange}
                                onZoomChange={changeZoom}
                                onCropSizeChange={handleCropSizeChange}
                                onMediaLoaded={handleMediaLoaded}
                                onInteractionStart={handleInteractionStart}
                                onInteractionEnd={handleInteractionEnd}
                            />
                        ) : (
                            ''
                        )}

                        {/* Nápověda zmizí po prvním posunu, upozornění na neostrou fotku zůstává. */}
                        <span
                            className={cn(
                                'pointer-events-none absolute top-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-zinc-900/80 px-2.5 py-1 text-xs whitespace-nowrap text-zinc-200 transition-opacity duration-300',
                                lowQuality ? 'text-warning' : touched && 'opacity-0',
                            )}
                            aria-live="polite"
                        >
                            {lowQuality ? (
                                <>
                                    <TriangleAlert className="size-3.5 shrink-0" aria-hidden />
                                    Výřez má jen {cropPixels} px, fotka bude neostrá
                                </>
                            ) : (
                                'Táhnutím posunete, kolečkem přiblížíte'
                            )}
                        </span>

                        <div className="absolute bottom-3 left-1/2 flex w-[min(23.75rem,calc(100%-1.5rem))] -translate-x-1/2 items-center gap-1 rounded-lg bg-zinc-900/80 px-1.5 py-1 backdrop-blur-sm">
                            <Button
                                variant="ghost"
                                size="icon-xs"
                                className={TOOL_BUTTON}
                                onClick={handleZoomOut}
                                aria-label="Oddálit"
                            >
                                <ZoomOut />
                            </Button>
                            <Slider
                                className="mx-1 [&_[data-slot=slider-range]]:bg-white [&_[data-slot=slider-thumb]]:border-white [&_[data-slot=slider-track]]:bg-white/20"
                                value={[zoom]}
                                min={fitZoom}
                                max={MAX_ZOOM}
                                step={0.01}
                                onValueChange={handleZoomSlider}
                                aria-label="Přiblížení"
                            />
                            <Button
                                variant="ghost"
                                size="icon-xs"
                                className={TOOL_BUTTON}
                                onClick={handleZoomIn}
                                aria-label="Přiblížit"
                            >
                                <ZoomIn />
                            </Button>
                            <span className="mx-0.5 h-4.5 w-px shrink-0 bg-white/20" aria-hidden />
                            <Button
                                variant="ghost"
                                size="icon-xs"
                                className={TOOL_BUTTON}
                                onClick={handleFitToggle}
                                disabled={fitZoom >= 1}
                                aria-pressed={fitted}
                                aria-label="Celá fotka"
                                title="Celá fotka"
                            >
                                <Maximize />
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon-xs"
                                className={TOOL_BUTTON}
                                onClick={handleReset}
                                aria-label="Obnovit výřez"
                                title="Obnovit výřez"
                            >
                                <RotateCcw />
                            </Button>
                        </div>

                        {dragOver ? (
                            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1.5 border-2 border-dashed border-white/60 bg-neutral-950/75 font-medium text-white">
                                <ImageUp className="size-6" aria-hidden />
                                Pusťte fotku sem
                            </div>
                        ) : (
                            ''
                        )}
                        {isBusyShown ? (
                            <div className="absolute inset-0 flex items-center justify-center gap-2 bg-neutral-950/45 text-white">
                                <LoaderCircle className="size-4.5 animate-spin" aria-hidden />
                                Ukládání…
                            </div>
                        ) : (
                            ''
                        )}
                    </div>
                </DialogBody>

                <DialogFooter className="sm:justify-between">
                    <Button variant="ghost" size="sm" onClick={onPickFile} disabled={pending}>
                        <ImageUp />
                        Jiná fotka
                    </Button>
                    <div className="flex flex-col-reverse gap-2 sm:flex-row">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleCancel}
                            disabled={pending}
                        >
                            Zrušit
                        </Button>
                        <Button size="sm" onClick={handleSave} disabled={pending || !area}>
                            Uložit
                        </Button>
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
