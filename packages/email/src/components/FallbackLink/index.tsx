import { InfoBox } from '../InfoBox'
import { Stack } from '../Stack'
import { Text } from '../Text'
import { FallbackLinkUrl } from './components/FallbackLinkUrl'

type Props = {
    href: string
    /** Věta o platnosti odkazu („Odkaz platí 1 hodinu.“). */
    validity?: string
}

/** Šedý box pod tlačítkem: platnost odkazu a celá adresa pro případ, že tlačítko nefunguje. */
export const FallbackLink = ({ href, validity }: Props) => (
    <InfoBox>
        <Stack gap={10}>
            <Text size="xsAlt" color="black70">
                {validity ? (
                    <>
                        {validity}
                        <br />
                    </>
                ) : (
                    ''
                )}
                Pokud tlačítko nefunguje, zkopírujte do prohlížeče tento odkaz:
            </Text>
            <FallbackLinkUrl href={href} />
        </Stack>
    </InfoBox>
)
