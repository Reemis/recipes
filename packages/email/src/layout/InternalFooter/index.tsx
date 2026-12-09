import { Container } from 'react-email'

import { Cell } from '../../components/Cell'
import { Text } from '../../components/Text'
import { Sizes } from '../../styles/theme'
import * as styles from './InternalFooter.styles'

/** Patička interních e-mailů (administrace): jen krátká věta pod bílým sloupcem. */
export const InternalFooter = () => (
    <Container width={Sizes.container} style={styles.container}>
        <Cell align="center" style={styles.base} className="email-content">
            <Text size="xs" color="black60" align="center">
                Tato zpráva byla odeslána automaticky z administrace receptů.
            </Text>
        </Cell>
    </Container>
)
