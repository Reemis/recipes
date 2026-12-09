import { Text } from 'react-email'

import { Cell } from '../../components/Cell'
import * as styles from './Header.styles'

/** Hlavička s názvem aplikace. Logo jako obrázek přibude s webem, kde bude veřejná adresa. */
export const Header = () => (
    <Cell style={styles.base} className="email-content">
        <Text style={styles.wordmark}>Recepty</Text>
    </Cell>
)
