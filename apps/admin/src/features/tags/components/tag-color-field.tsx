'use client'

import { useState } from 'react'

import { Check } from 'lucide-react'
import { useController, type Control } from 'react-hook-form'

import { TAG_COLORS, type HexColor } from '@repo/db/schema'

import { FieldLegend, FieldSet } from '@/components/ui/field'
import { TAG_COLOR_LABELS } from '@/features/tags/constants'
import type { SaveTagData } from '@/features/tags/schema'
import { isHexColor, tagColorProps } from '@/features/tags/tag-color'

import { TagColorPicker } from './tag-color-picker'

/** Výběr barvy štítku. Nativní radio pod barvou: funguje klávesnice i čtečka. */
export const TagColorField = ({ control }: { control: Control<SaveTagData> }) => {
    const { field } = useController({ control, name: 'color' })
    // Vlastní barva se po přepnutí na paletu nezapomene.
    const [lastCustomColor, setLastCustomColor] = useState<HexColor | null>(null)
    const customColor = isHexColor(field.value) ? field.value : lastCustomColor

    return (
        <FieldSet className="gap-2">
            <FieldLegend variant="label" className="mb-2">
                Barva
            </FieldLegend>
            <div className="flex flex-wrap gap-1.5 sm:gap-2">
                {TAG_COLORS.map(color => {
                    const handleChange = () => {
                        setLastCustomColor(customColor)
                        field.onChange(color)
                    }

                    return (
                        <label
                            key={color}
                            {...tagColorProps(color)}
                            title={TAG_COLOR_LABELS[color]}
                            className="flex size-6 bg-tag-swatch sm:size-7 cursor-pointer items-center justify-center rounded-full text-tag-swatch-foreground ring-offset-2 ring-offset-popover has-checked:ring-2 has-checked:ring-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring"
                        >
                            <input
                                type="radio"
                                name={field.name}
                                value={color}
                                checked={field.value === color}
                                onChange={handleChange}
                                className="sr-only"
                                aria-label={TAG_COLOR_LABELS[color]}
                            />
                            {field.value === color ? <Check className="size-4" aria-hidden /> : ''}
                        </label>
                    )
                })}
                <TagColorPicker
                    color={customColor}
                    selected={isHexColor(field.value)}
                    onChange={field.onChange}
                />
            </div>
        </FieldSet>
    )
}
