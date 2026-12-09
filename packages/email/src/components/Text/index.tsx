import type { ReactNode } from 'react'

import { Text as EmailText } from 'react-email'

import { withNbsp } from '../../utils/nbsp'
import type { TextColor, TextSize } from './Text.styles'
import * as styles from './Text.styles'

type Props = {
    children: ReactNode
    size?: TextSize
    color?: TextColor
    align?: 'left' | 'center'
}

export const Text = ({ children, size = 'sm', color = 'black', align }: Props) => (
    <EmailText
        style={{ ...styles.base, ...styles.size[size], ...styles.color[color], textAlign: align }}
    >
        {withNbsp(children)}
    </EmailText>
)
