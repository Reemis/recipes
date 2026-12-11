import type { CSSProperties } from 'react'

import { msoLineHeight } from '../../../../styles/compat'
import { vars } from '../../../../styles/theme'

/** Odsazení a pozadí na buňce, Outlook je u odstavce nebere. */
export const base = {
    padding: '10px',
    backgroundColor: vars.color.white,
} satisfies CSSProperties

/** Adresa s tokenem je dlouhá a bez mezer, musí jít zalomit kdekoliv, jinak roztáhne sloupec. */
export const text = {
    ...msoLineHeight,
    margin: 0,
    fontFamily: vars.font.body,
    fontSize: vars.fontSize.xsAlt,
    lineHeight: '20px',
    wordBreak: 'break-all',
} satisfies CSSProperties

export const link = {
    color: vars.color.black,
    textDecoration: 'underline',
} satisfies CSSProperties
