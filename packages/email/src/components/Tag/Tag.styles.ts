import type { CSSProperties } from 'react'

import { msoLineHeight } from '../../styles/compat'
import { vars } from '../../styles/theme'

/** Odsazení na buňce, `span` by ho v Outlooku ztratil. Šedá, ať se interní e-mail nesplete se zákaznickým. */
export const base = {
    ...msoLineHeight,
    padding: '4px 10px',
    fontFamily: vars.font.body,
    fontSize: vars.fontSize.xs,
    fontWeight: vars.fontWeight.bold,
    lineHeight: '14px',
    color: vars.color.black,
    backgroundColor: vars.color.black5,
} satisfies CSSProperties
