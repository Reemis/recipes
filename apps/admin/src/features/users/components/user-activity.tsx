import type { users } from '@repo/data-access'

import { siteDate } from '@/lib/date'

type UserActivityProps = {
    user: users.UserAdminListItem
}

type ActivityRowProps = {
    label: string
    date: Date | null
    empty: string
}

const ActivityRow = ({ label, date, empty }: ActivityRowProps) => (
    <div className="flex items-start justify-between gap-4 border-b py-2.5 last:border-b-0">
        <dt className="text-muted-foreground">{label}</dt>
        <dd className="text-right">
            {date ? (
                <>
                    {siteDate.formatRelative(date)}
                    <time
                        dateTime={date.toISOString()}
                        className="block text-xs text-muted-foreground tabular-nums"
                    >
                        {siteDate.formatDateTime(date)}
                    </time>
                </>
            ) : (
                <span className="text-muted-foreground">{empty}</span>
            )}
        </dd>
    </div>
)

/** Údaje, které už jsou u účtu uložené (bez samostatného záznamu aktivity). */
export const UserActivity = ({ user }: UserActivityProps) => (
    <dl className="-my-2.5 flex flex-col">
        <ActivityRow
            label="Poslední přihlášení"
            date={user.lastLoginAt}
            empty="Zatím se nepřihlásil"
        />
        <ActivityRow label="Účet vytvořen" date={user.createdAt} empty="Neuvedeno" />
    </dl>
)
