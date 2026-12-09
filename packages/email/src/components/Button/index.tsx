import type { ReactNode } from 'react'

import { Button as EmailButton } from 'react-email'

import type { ButtonColor } from './Button.styles'
import * as styles from './Button.styles'

type Props = {
    children: ReactNode
    href: string
    color?: ButtonColor
}

export const Button = ({ children, href, color = 'brand' }: Props) => (
    <EmailButton href={href} style={{ ...styles.base, ...styles.color[color] }}>
        {children}
    </EmailButton>
)
