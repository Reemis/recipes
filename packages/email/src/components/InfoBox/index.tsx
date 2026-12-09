import type { ReactNode } from 'react'

import { Cell } from '../Cell'
import * as styles from './InfoBox.styles'

/** Šedý box s doplňující informací. */
export const InfoBox = ({ children }: { children: ReactNode }) => (
    <Cell style={styles.base}>{children}</Cell>
)
