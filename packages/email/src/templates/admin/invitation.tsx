import { Button } from '../../components/Button'
import { Content } from '../../components/Content'
import { FallbackLink } from '../../components/FallbackLink'
import { Footnote } from '../../components/Footnote'
import { Heading } from '../../components/Heading'
import { Stack } from '../../components/Stack'
import { Tag } from '../../components/Tag'
import { Text } from '../../components/Text'
import { Layout } from '../../layout/Layout'

type InvitationEmailProps = {
    invitedBy: string
    activateUrl: string
    expiresInDays: number
}

/** Pozvánka do administrace. Odkaz vede na nastavení jména a hesla. */
export const InvitationEmail = ({
    invitedBy,
    activateUrl,
    expiresInDays,
}: InvitationEmailProps) => (
    <Layout preview={`${invitedBy} vás zve do administrace receptů`}>
        <Content>
            <Stack gap={25}>
                <Stack gap={10}>
                    <Tag>Administrace</Tag>
                    <Heading>Pozvánka do administrace</Heading>
                    <Text>
                        Dobrý den,
                        <br />
                        {invitedBy} vás zve do administrace receptů. Tlačítkem níže si nastavíte
                        jméno a heslo a účet bude připravený.
                    </Text>
                </Stack>

                <Button color="black" href={activateUrl}>
                    Přijmout pozvánku
                </Button>

                <FallbackLink
                    href={activateUrl}
                    validity={`Pozvánka platí ${expiresInDays} dní.`}
                />

                <Footnote>Pokud pozvánku nečekáte, e-mail ignorujte.</Footnote>
            </Stack>
        </Content>
    </Layout>
)

InvitationEmail.PreviewProps = {
    invitedBy: 'Roman Mencl',
    activateUrl: 'http://localhost:3001/activate?token=abc123',
    expiresInDays: 7,
} satisfies InvitationEmailProps

export default InvitationEmail
