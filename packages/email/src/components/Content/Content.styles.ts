import type { CSSProperties } from 'react'

import { Sizes } from '../../styles/theme'

/** Obsah mezi hlavičkou a patičkou. Hlavička má pod sebou vlastní odstup. */
export const base = {
    padding: `15px ${Sizes.gutter}px 55px`,
} satisfies CSSProperties
