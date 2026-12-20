'use client'

import { useState, type ChangeEvent } from 'react'

import { Check, Plus } from 'lucide-react'
import { HexColorPicker } from 'react-colorful'

import type { HexColor } from '@repo/db/schema'

import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { parseHexColor, tagColorProps } from '@/features/tags/tag-color'
import { cn } from '@/lib/utils'

/** Barva nabídnutá při prvním otevření. */
const DEFAULT_COLOR: HexColor = '#3b82f6'

type TagColorPickerProps = {
    /** `null`, dokud vlastní barva není vybraná. */
    color: HexColor | null
    /** Štítek má vlastní barvu, ne barvu z palety. */
    selected: boolean
    onChange: (color: HexColor) => void
}

/** Tlačítko s výběrem vlastní barvy štítku. */
export const TagColorPicker = ({ color, selected, onChange }: TagColorPickerProps) => {
    const pickerColor = color ?? DEFAULT_COLOR
    // Rozepsaný text, dokud je pole aktivní. Jinak pole ukazuje vybranou barvu.
    const [draft, setDraft] = useState<string | null>(null)

    const handleColorChange = (value: string) => {
        const parsed = parseHexColor(value)

        if (parsed) {
            onChange(parsed)
        }
    }
    const handleOpenChange = (open: boolean) => {
        setDraft(null)

        if (open) {
            onChange(pickerColor)
        }
    }
    const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
        setDraft(event.target.value)
        handleColorChange(event.target.value)
    }
    const handleInputBlur = () => setDraft(null)

    return (
        <Popover onOpenChange={handleOpenChange}>
            <PopoverTrigger
                {...tagColorProps(pickerColor)}
                aria-label="Vlastní barva"
                aria-pressed={selected}
                title="Vlastní barva"
                className={cn(
                    'flex size-6 cursor-pointer items-center justify-center rounded-full outline-offset-5 outline-ring focus-visible:outline-2 sm:size-7',
                    color
                        ? 'rainbow-ring bg-tag-swatch text-tag-swatch-foreground'
                        : 'rainbow-fill text-white',
                )}
            >
                {selected ? <Check className="size-4" aria-hidden /> : ''}
                {color ? '' : <Plus className="size-4" aria-hidden />}
            </PopoverTrigger>
            <PopoverContent aria-label="Vlastní barva" className="w-60 gap-3 p-3">
                <HexColorPicker
                    color={pickerColor}
                    onChange={handleColorChange}
                    className="color-picker"
                />
                <Input
                    value={draft ?? pickerColor}
                    onChange={handleInputChange}
                    onBlur={handleInputBlur}
                    aria-label="Barva v zápisu HEX"
                    autoComplete="off"
                    spellCheck={false}
                    maxLength={7}
                    className="font-mono"
                />
            </PopoverContent>
        </Popover>
    )
}
