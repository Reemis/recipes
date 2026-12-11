import type { ReactNode } from 'react'

import { Container } from '../../components/Container'
import { EmailShell } from '../EmailShell'
import { Header } from '../Header'
import { InternalFooter } from '../InternalFooter'

type Props = {
    children: ReactNode
    /** Text náhledu v seznamu zpráv. */
    preview: string
}

/** Rám e-mailů: podklad, bílý sloupec s hlavičkou a věta pod sloupcem. */
export const Layout = ({ children, preview }: Props) => (
    <EmailShell preview={preview}>
        <Container background="white">
            <Header />
            {children}
        </Container>
        <InternalFooter />
    </EmailShell>
)
