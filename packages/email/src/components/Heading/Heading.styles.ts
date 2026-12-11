import type { CSSProperties } from 'react'

import { msoLineHeight } from '../../styles/compat'
import { vars } from '../../styles/theme'

// Řádkování v px, klienti počítají násobek z různých metrik náhradního písma.
export const base = {
    ...msoLineHeight,
    margin: 0,
    fontFamily: vars.font.body,
    fontSize: vars.headings.md,
    lineHeight: '34px',
    fontWeight: vars.fontWeight.bold,
    color: vars.color.black,
} satisfies CSSProperties
