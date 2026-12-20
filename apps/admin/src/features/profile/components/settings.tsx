import type { ComponentProps, ReactNode } from 'react'

import { cn } from '@/lib/utils'

/** Skupina nastavení s nadpisem nad rámečkem (styl nastavení v Linear). */
export const SettingsSection = ({ title, children }: { title: string; children: ReactNode }) => (
    <section className="flex flex-col gap-2">
        <h2 className="px-0.5 text-sm font-medium text-muted-foreground">{title}</h2>
        <div className="divide-y rounded-xl border bg-card">{children}</div>
    </section>
)

type SettingsRowProps = Omit<ComponentProps<'div'>, 'title'> & {
    title: ReactNode
    description?: ReactNode
    /** Prvek před textem (fotka). */
    media?: ReactNode
    /** Ovládání vpravo (tlačítka, hodnota). */
    actions?: ReactNode
}

/** Řádek nastavení: popisek a vysvětlení vlevo, ovládání vpravo. */
export const SettingsRow = ({
    title,
    description,
    media,
    actions,
    className,
    ...props
}: SettingsRowProps) => (
    <div
        className={cn('flex min-h-14 flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3', className)}
        {...props}
    >
        {media}
        <div className="min-w-0 flex-1">
            <div className="text-sm font-medium">{title}</div>
            {description ? <div className="text-xs text-muted-foreground">{description}</div> : ''}
        </div>
        {actions ? <div className="flex items-center gap-2">{actions}</div> : ''}
    </div>
)
