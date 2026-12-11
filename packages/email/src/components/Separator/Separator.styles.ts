import type { CSSProperties } from 'react'

import { msoLineHeight } from '../../styles/compat'
import { vars } from '../../styles/theme'

/**
 * Linka jako 1px buňka s pozadím, ne `<hr>`, ten má v Outlooku vlastní okraje a barvu.
 * Písmo a řádkování 1 px, jinak by buňku s `&nbsp;` roztáhly.
 */
export const base = {
    ...msoLineHeight,
    height: '1px',
    fontSize: '1px',
    lineHeight: '1px',
    backgroundColor: vars.color.black10,
} satisfies CSSProperties
