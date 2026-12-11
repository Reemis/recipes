import { Cell } from '../../components/Cell'
import { Container } from '../../components/Container'
import { Text } from '../../components/Text'
import * as styles from './InternalFooter.styles'

/** Patička interních e-mailů (administrace): jen krátká věta pod bílým sloupcem. */
export const InternalFooter = () => (
    <Container>
        <Cell align="center" style={styles.base}>
            <Text size="xs" color="black60" align="center">
                Tato zpráva byla odeslána automaticky z administrace receptů.
            </Text>
        </Cell>
    </Container>
)
