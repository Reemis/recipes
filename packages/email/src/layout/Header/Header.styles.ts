import type { CSSProperties } from 'react'

import { Sizes, vars } from '../../styles/theme'
import { msoLineHeight } from '../../utils/mso'

export const base = {
    padding: `40px ${Sizes.gutter}px 30px`,
} satisfies CSSProperties

export const wordmark = {
    ...msoLineHeight,
    margin: 0,
    fontFamily: vars.font.body,
    fontSize: '22px',
    lineHeight: '26px',
    fontWeight: vars.fontWeight.bold,
    color: vars.color.brand,
} satisfies CSSProperties
