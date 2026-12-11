import { Img } from 'react-email'

import { Cell } from '../../components/Cell'
import { asset } from '../../utils/asset'
import * as styles from './Header.styles'

export const Header = () => (
    <Cell style={styles.base}>
        <Img
            src={asset('logo.png')}
            width={styles.LOGO_WIDTH}
            height={styles.LOGO_HEIGHT}
            alt="Recepty na druhou"
            style={styles.logo}
        />
    </Cell>
)
