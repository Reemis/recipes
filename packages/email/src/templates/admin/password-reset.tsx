import { Button } from '../../components/Button'
import { Content } from '../../components/Content'
import { FallbackLink } from '../../components/FallbackLink'
import { Footnote } from '../../components/Footnote'
import { Heading } from '../../components/Heading'
import { Stack } from '../../components/Stack'
import { Tag } from '../../components/Tag'
import { Text } from '../../components/Text'
import { Layout } from '../../layout/Layout'

type PasswordResetEmailProps = {
    resetUrl: string
}

/** Obnovení hesla do administrace. Odkaz z better-auth platí 1 hodinu. */
export const PasswordResetEmail = ({ resetUrl }: PasswordResetEmailProps) => (
    <Layout preview="Odkaz pro nastavení nového hesla k administraci receptů">
        <Content>
            <Stack gap={25}>
                <Stack gap={10}>
                    <Tag>Administrace</Tag>
                    <Heading>Obnovení hesla</Heading>
                    <Text>
                        Dobrý den,
                        <br />
                        obdrželi jsme žádost o obnovení hesla k vašemu účtu. Nové heslo si nastavíte
                        tlačítkem níže.
                    </Text>
                </Stack>

                <Button color="black" href={resetUrl}>
                    Nastavit nové heslo
                </Button>

                <FallbackLink href={resetUrl} validity="Odkaz platí 1 hodinu." />

                <Footnote>Pokud jste o obnovení hesla nežádali, e-mail ignorujte.</Footnote>
            </Stack>
        </Content>
    </Layout>
)

PasswordResetEmail.PreviewProps = {
    resetUrl: 'http://localhost:3001/reset-password?token=abc123',
} satisfies PasswordResetEmailProps

export default PasswordResetEmail
