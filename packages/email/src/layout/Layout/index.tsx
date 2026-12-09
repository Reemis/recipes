import type { ReactNode } from 'react'

import { Container } from 'react-email'

import { Sizes } from '../../styles/theme'
import { EmailShell } from '../EmailShell'
import { Header } from '../Header'
import { InternalFooter } from '../InternalFooter'
import * as styles from './Layout.styles'

type Props = {
    children: ReactNode
    /** Text náhledu v seznamu zpráv. */
    preview: string
}

/** Rám e-mailů: podklad, bílý sloupec 600 px s hlavičkou a věta pod sloupcem. */
export const Layout = ({ children, preview }: Props) => (
    <EmailShell preview={preview}>
        <Container width={Sizes.container} style={styles.container}>
            <Header />
            {children}
        </Container>
        <InternalFooter />
    </EmailShell>
)
