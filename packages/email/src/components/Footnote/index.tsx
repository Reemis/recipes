import type { ReactNode } from 'react'

import { Separator } from '../Separator'
import { Stack } from '../Stack'
import { Text } from '../Text'

/** Doplňující šedý text na konci obsahu, oddělený linkou. */
export const Footnote = ({ children }: { children: ReactNode }) => (
    <Stack gap={25}>
        <Separator />
        <Text size="xsAlt" color="black60">
            {children}
        </Text>
    </Stack>
)
