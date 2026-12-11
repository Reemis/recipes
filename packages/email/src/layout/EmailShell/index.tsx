import type { ReactNode } from 'react'

import { Body, Head, Html, Preview } from 'react-email'

import * as styles from './EmailShell.styles'

type Props = {
    children: ReactNode
    preview: string
}

/** Vnější obal e-mailu: dokument, hlavička s meta značkami a podklad. */
export const EmailShell = ({ children, preview }: Props) => (
    <Html lang="cs">
        <Head>
            {/* Světlý vzhled, klienti s tmavým režimem pak barvy aspoň neobracejí naslepo. */}
            <meta name="color-scheme" content="light" />
            <meta name="supported-color-schemes" content="light" />
            {/* Apple Mail bez nich dělá odkazy z čísel, adres, dat a e-mailů sám. */}
            <meta
                name="format-detection"
                content="telephone=no, date=no, address=no, email=no, url=no"
            />
            <style>{styles.head}</style>
        </Head>
        <Preview>{preview}</Preview>
        {/* `id` pro Gmail, viz `styles/compat.ts`. */}
        <Body id="body" lang="cs" style={styles.body}>
            {children}
        </Body>
    </Html>
)
