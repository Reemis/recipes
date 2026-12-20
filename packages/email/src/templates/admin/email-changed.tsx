import { Content } from '../../components/Content'
import { Footnote } from '../../components/Footnote'
import { Heading } from '../../components/Heading'
import { Stack } from '../../components/Stack'
import { Tag } from '../../components/Tag'
import { Text } from '../../components/Text'
import { Layout } from '../../layout/Layout'

type EmailChangedEmailProps = {
    newEmail: string
}

/** Upozornění na původní adresu po dokončené změně e-mailu. */
export const EmailChangedEmail = ({ newEmail }: EmailChangedEmailProps) => (
    <Layout preview={`E-mail k účtu je nově ${newEmail}`}>
        <Content>
            <Stack gap={25}>
                <Stack gap={10}>
                    <Tag>Administrace</Tag>
                    <Heading>E-mail k účtu byl změněn</Heading>
                    <Text>
                        Dobrý den,
                        <br />k účtu v administraci receptů se nově přihlašuje adresou {newEmail}.
                        Ostatní zařízení byla odhlášena.
                    </Text>
                </Stack>

                <Footnote>
                    Pokud jste změnu neprováděli, kontaktujte prosím správce administrace.
                </Footnote>
            </Stack>
        </Content>
    </Layout>
)

EmailChangedEmail.PreviewProps = {
    newEmail: 'jana.novakova@example.com',
} satisfies EmailChangedEmailProps

export default EmailChangedEmail
