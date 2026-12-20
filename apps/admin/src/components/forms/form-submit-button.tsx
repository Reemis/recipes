import type { ComponentProps, ReactNode } from 'react'

import { StatusLabel } from '@/components/status-label'
import { Button } from '@/components/ui/button'

type FormSubmitButtonProps = Omit<ComponentProps<typeof Button>, 'type' | 'children'> & {
    /** Formulář se odesílá: tlačítko je zamčené a po chvíli ukáže `busyLabel`. */
    isBusy: boolean
    busyLabel: string
    children: ReactNode
}

export const FormSubmitButton = ({
    isBusy,
    busyLabel,
    disabled = false,
    children,
    ...props
}: FormSubmitButtonProps) => (
    <Button {...props} type="submit" disabled={disabled || isBusy}>
        <StatusLabel
            status={isBusy ? 'busy' : 'idle'}
            busyStatus="busy"
            labels={{ idle: children, busy: busyLabel }}
        />
    </Button>
)
