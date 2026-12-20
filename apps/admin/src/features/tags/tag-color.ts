import type { HexColor, TagColor } from '@repo/db/schema'

export const isHexColor = (color: TagColor): color is HexColor => color.startsWith('#')

/** Převede zápis `#abc`, `AABBCC` apod. na `#rrggbb`, neplatný na `null`. */
export const parseHexColor = (value: string): HexColor | null => {
    const hex = value.trim().replace(/^#/, '').toLowerCase()

    if (/^[0-9a-f]{6}$/.test(hex)) {
        return `#${hex}`
    }

    if (/^[0-9a-f]{3}$/.test(hex)) {
        return `#${hex.replace(/./g, '$&$&')}`
    }

    return null
}

/** Nastaví prvku barvu štítku pro třídy `bg-tag-*` a `text-tag-*`. */
export const tagColorProps = (color: TagColor) =>
    isHexColor(color) ? { style: { '--tag-base': color } } : { 'data-tag-color': color }
