import { Children, type ReactNode } from 'react'

import type { Gap } from '../../styles/theme'

type Props = {
    children: ReactNode
    gap: Gap
    align?: 'left' | 'center'
}

/**
 * Bloky pod sebou s mezerou. Jedna tabulka, každý blok ve vlastním řádku s horním odsazením
 * buňky: `margin` Outlook ignoruje a `gap` e-mailoví klienti neznají. Prázdné bloky (`''`
 * z podmínky) se přeskočí, ať po nich nezůstane mezera.
 */
export const Stack = ({ children, gap, align }: Props) => {
    const items = Children.toArray(children).filter(child => child !== '')

    return (
        <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} border={0}>
            <tbody>
                {items.map((child, index) => (
                    <tr key={index}>
                        <td
                            align={align}
                            style={{
                                paddingTop: index > 0 ? `${gap}px` : undefined,
                                textAlign: align,
                            }}
                        >
                            {child}
                        </td>
                    </tr>
                ))}
            </tbody>
        </table>
    )
}
