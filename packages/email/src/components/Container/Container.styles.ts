import type { CSSProperties } from 'react'

import { Media } from '../../styles/media'
import { vars } from '../../styles/theme'

/** Šířka sloupce e-mailu. */
export const CONTAINER_WIDTH = 600

/** Vodorovné odsazení obsahu, na telefonu užší. */
export const containerPadding = {
    small: 25,
    medium: 50,
}

/** Třída buňky s gutterem, přes ni ho `gutterStyles` na telefonu zúží. */
export const GUTTER_CLASS_NAME = 'email-gutter'

export const base = {
    width: '100%',
    maxWidth: `${CONTAINER_WIDTH}px`,
} satisfies CSSProperties

export const background = {
    white: { backgroundColor: vars.color.white },
} satisfies Record<string, CSSProperties>

export type ContainerBackground = keyof typeof background

export const gutter = {
    padding: `0 ${containerPadding.medium}px`,
} satisfies CSSProperties

/** Do `<head>` (`EmailShell`). Inline odsazení přebije jen `!important`. */
export const gutterStyles = `
    @media ${Media.mediumDown} {
        .${GUTTER_CLASS_NAME} {
            padding-left: ${containerPadding.small}px !important;
            padding-right: ${containerPadding.small}px !important;
        }
    }
`
