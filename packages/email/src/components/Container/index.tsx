import type { ReactNode } from 'react'

import { Container as EmailContainer, Section } from 'react-email'

import type { ContainerBackground } from './Container.styles'
import * as styles from './Container.styles'

type Props = {
    children: ReactNode
    background?: ContainerBackground
    /** Bez gutteru, obsah jde až po hrany sloupce. */
    pure?: boolean
}

/** Sloupec e-mailu: nese jen šířku a gutter. Svislé odsazení patří obsahu uvnitř. */
export const Container = ({ children, background, pure }: Props) => (
    // Atribut `width` drží šířku v Outlooku, který `max-width` nezná.
    <EmailContainer
        width={styles.CONTAINER_WIDTH}
        style={{ ...styles.base, ...(background ? styles.background[background] : {}) }}
    >
        {pure ? (
            children
        ) : (
            <Section style={styles.gutter} tdClassName={styles.GUTTER_CLASS_NAME}>
                {children}
            </Section>
        )}
    </EmailContainer>
)
