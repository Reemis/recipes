import type { CSSProperties } from 'react'

import { Sizes } from '../../styles/theme'

/** Sloupec pod obsahem na podkladu, stejná šířka, bez bílé plochy. */
export const container = {
    width: '100%',
    maxWidth: `${Sizes.container}px`,
} satisfies CSSProperties

export const base = {
    padding: `25px ${Sizes.gutter}px 0`,
} satisfies CSSProperties
