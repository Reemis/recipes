import type { ReactNode } from 'react'

import { Heading as EmailHeading } from 'react-email'

import { withNbsp } from '../../utils/nbsp'
import * as styles from './Heading.styles'

export const Heading = ({ children }: { children: ReactNode }) => (
    <EmailHeading as="h1" style={styles.base}>
        {withNbsp(children)}
    </EmailHeading>
)
