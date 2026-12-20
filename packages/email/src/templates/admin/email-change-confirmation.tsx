import { Button } from '../../components/Button'
import { Content } from '../../components/Content'
import { FallbackLink } from '../../components/FallbackLink'
import { Footnote } from '../../components/Footnote'
import { Heading } from '../../components/Heading'
import { Stack } from '../../components/Stack'
import { Tag } from '../../components/Tag'
import { Text } from '../../components/Text'
import { Layout } from '../../layout/Layout'

type EmailChangeConfirmationEmailProps = {
    newEmail: string
    confirmUrl: string
}

/**
 * Potvrzení změny e-mailu ze současné adresy (první krok). Až po něm přijde ověření na novou
 * adresu, ukradené přihlášení tak účet samo nepřevede. Odkaz z better-auth platí 30 minut.
 */
export const EmailChangeConfirmationEmail = ({
    newEmail,
    confirmUrl,
}: EmailChangeConfirmationEmailProps) => (
    <Layout preview={`Potvrzení změny e-mailu na ${newEmail}`}>
        <Content>
            <Stack gap={25}>
                <Stack gap={10}>
                    <Tag>Administrace</Tag>
                    <Heading>Potvrzení změny e-mailu</Heading>
                    <Text>
                        Dobrý den,
                        <br />
                        někdo s vaším heslem požádal o změnu e-mailu k účtu na adresu {newEmail}. Po
                        potvrzení přijde na novou adresu odkaz k jejímu ověření.
                    </Text>
                </Stack>

                <Button color="black" href={confirmUrl}>
                    Potvrdit změnu
                </Button>

                <FallbackLink href={confirmUrl} validity="Odkaz platí 30 minut." />

                <Footnote>
                    Pokud jste o změnu nežádali, nic nepotvrzujte a změňte si heslo. Rozpracovaná
                    změna se tím zruší.
                </Footnote>
            </Stack>
        </Content>
    </Layout>
)

EmailChangeConfirmationEmail.PreviewProps = {
    newEmail: 'jana.novakova@example.com',
    confirmUrl: 'http://localhost:3001/api/auth/verify-email?token=abc123',
} satisfies EmailChangeConfirmationEmailProps

export default EmailChangeConfirmationEmail
