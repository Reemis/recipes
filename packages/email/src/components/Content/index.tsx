import type { ReactNode } from 'react'

import { Section } from 'react-email'

import * as styles from './Content.styles'

/** Odsazený blok obsahu, třída `email-content` zúží odsazení na telefonu. */
export const Content = ({ children }: { children: ReactNode }) => (
    <Section style={styles.base} tdClassName="email-content">
        {children}
    </Section>
)
