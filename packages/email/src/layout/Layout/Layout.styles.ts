import type { CSSProperties } from 'react'

import { Sizes, vars } from '../../styles/theme'

export const container = {
    width: '100%',
    maxWidth: `${Sizes.container}px`,
    backgroundColor: vars.color.white,
} satisfies CSSProperties
