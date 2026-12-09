import type { CSSProperties } from 'react'

import { vars } from '../../styles/theme'

/** Výška vzniká z odsazení: react-email ho převádí i pro Outlook, `height` by Outlook ignoroval. */
export const base = {
    padding: '16px 30px',
    display: 'inline-block',
    fontFamily: vars.font.body,
    fontSize: vars.fontSize.sm,
    fontWeight: vars.fontWeight.bold,
    textAlign: 'center',
    textDecoration: 'none',
    borderRadius: '6px',
} satisfies CSSProperties

export const color = {
    brand: {
        color: vars.color.white,
        backgroundColor: vars.color.brand,
    },
    black: {
        color: vars.color.white,
        backgroundColor: vars.color.black,
    },
} satisfies Record<string, CSSProperties>

export type ButtonColor = keyof typeof color
