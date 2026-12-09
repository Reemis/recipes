import type { CSSProperties, ReactNode } from 'react'

import { Column, Row } from 'react-email'

type Props = {
    children: ReactNode
    /** Styl buňky (odsazení, pozadí, rámeček). Outlook je u `<p>` a `<table>` bere jen zčásti. */
    style?: CSSProperties
    /** Zarovnání atributem. Outlook ignoruje `margin: auto` i zděděné `text-align`. */
    align?: 'left' | 'center'
    /** `auto`: tabulka jen tak široká jako obsah (štítek). Jinak přes celou šířku. */
    width?: '100%' | 'auto'
    className?: string
}

/**
 * Jedna buňka z `Row` a `Column`, spolehlivý obal pro blok s odsazením nebo pozadím napříč
 * klienty včetně Outlooku. Styl i zarovnání leží na `<td>`, ne na `<table>` jako u `Section`.
 */
export const Cell = ({ children, style, align, width = '100%', className }: Props) => (
    // `Row` má výchozí šířku 100 % a `align="center"`, u štítku obojí vypnout.
    <Row
        width={width === '100%' ? '100%' : undefined}
        align={width === '100%' ? 'center' : undefined}
    >
        <Column align={align} className={className} style={{ textAlign: align, ...style }}>
            {children}
        </Column>
    </Row>
)
