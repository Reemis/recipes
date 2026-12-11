import type { CSSProperties } from 'react'

import { msoLineHeight } from '../../styles/compat'
import { vars } from '../../styles/theme'

/** Odstavec. Nuluje výchozí okraje `Text` z react-email (16px 0), mezery drží rodič. */
export const base = {
    ...msoLineHeight,
    margin: 0,
    fontFamily: vars.font.body,
    fontWeight: vars.fontWeight.regular,
} satisfies CSSProperties

export const size = {
    xs: { fontSize: vars.fontSize.xs, lineHeight: '16px' },
    xsAlt: { fontSize: vars.fontSize.xsAlt, lineHeight: '20px' },
    sm: { fontSize: vars.fontSize.sm, lineHeight: '24px' },
} satisfies Record<string, CSSProperties>

export const color = {
    black: { color: vars.color.black },
    black60: { color: vars.color.black60 },
    black70: { color: vars.color.black70 },
} satisfies Record<string, CSSProperties>

export type TextSize = keyof typeof size
export type TextColor = keyof typeof color
