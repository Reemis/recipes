import { Link, Text } from 'react-email'

import { Cell } from '../../../Cell'
import * as styles from './FallbackLinkUrl.styles'

/** Celá adresa pro případ, že tlačítko v klientu nefunguje a je třeba ji zkopírovat. */
export const FallbackLinkUrl = ({ href }: { href: string }) => (
    <Cell align="center" style={styles.base}>
        <Text style={styles.text}>
            <Link href={href} style={styles.link}>
                {href}
            </Link>
        </Text>
    </Cell>
)
