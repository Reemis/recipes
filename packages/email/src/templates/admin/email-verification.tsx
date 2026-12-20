import { Button } from '../../components/Button'
import { Content } from '../../components/Content'
import { FallbackLink } from '../../components/FallbackLink'
import { Footnote } from '../../components/Footnote'
import { Heading } from '../../components/Heading'
import { Stack } from '../../components/Stack'
import { Tag } from '../../components/Tag'
import { Text } from '../../components/Text'
import { Layout } from '../../layout/Layout'

type EmailVerificationEmailProps = {
    verifyUrl: string
}

/** Ověření nové adresy (druhý krok změny e-mailu). Po ověření se e-mail k účtu změní. */
export const EmailVerificationEmail = ({ verifyUrl }: EmailVerificationEmailProps) => (
    <Layout preview="Ověření nového e-mailu k administraci receptů">
        <Content>
            <Stack gap={25}>
                <Stack gap={10}>
                    <Tag>Administrace</Tag>
                    <Heading>Ověření nového e-mailu</Heading>
                    <Text>
                        Dobrý den,
                        <br />
                        tato adresa má nahradit současný e-mail k účtu v administraci receptů. Změnu
                        dokončíte tlačítkem níže, pak se budete přihlašovat touto adresou.
                    </Text>
                </Stack>

                <Button color="black" href={verifyUrl}>
                    Ověřit e-mail
                </Button>

                <FallbackLink href={verifyUrl} validity="Odkaz platí 30 minut." />

                <Footnote>
                    Pokud o změnu nevíte, e-mail ignorujte. Účet zůstane beze změny.
                </Footnote>
            </Stack>
        </Content>
    </Layout>
)

EmailVerificationEmail.PreviewProps = {
    verifyUrl: 'http://localhost:3001/api/auth/verify-email?token=abc123',
} satisfies EmailVerificationEmailProps

export default EmailVerificationEmail
