import type { ReactNode } from 'react'

import { Section } from 'react-email'

import * as styles from './Content.styles'

export const Content = ({ children }: { children: ReactNode }) => (
    <Section style={styles.base}>{children}</Section>
)
