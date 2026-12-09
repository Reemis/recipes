import type { ReactNode } from 'react'

import { Cell } from '../Cell'
import * as styles from './Tag.styles'

/** Štítek: buňka široká jen podle textu. */
export const Tag = ({ children }: { children: ReactNode }) => (
    <Cell width="auto" style={styles.base}>
        {children}
    </Cell>
)
