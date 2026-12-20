import type { Metadata } from 'next'

import { users } from '@repo/data-access'
import { getFileUrl } from '@repo/files'

import { PageContent } from '@/components/layout/page-content'
import { PageHeader, PageHeaderTitle } from '@/components/layout/page-header'
import { Badge } from '@/components/ui/badge'
import { AvatarField } from '@/features/profile/components/avatar-field'
import { ChangePasswordDialog } from '@/features/profile/components/change-password-dialog'
import { EmailChangeNotice } from '@/features/profile/components/email-change-notice'
import { EmailField } from '@/features/profile/components/email-field'
import {
    ProfileFormProvider,
    ProfileNameField,
    ProfileSaveActions,
} from '@/features/profile/components/profile-form'
import { SettingsRow, SettingsSection } from '@/features/profile/components/settings'
import { ROLE_DESCRIPTIONS } from '@/features/profile/constants'
import { ROLE_LABELS, toUserRole } from '@/lib/acl'
import { requireSession } from '@/lib/auth/session'
import { siteDate } from '@/lib/date'

export const metadata: Metadata = {
    title: 'Profil',
}

/** Náhled stávající fotky pro úpravu výřezu, výřez je v procentech, takže sedí i na zmenšenině. */
const AVATAR_PREVIEW = { width: 1024, height: 1024 }

export default async function ProfilePage({ searchParams }: PageProps<'/profile'>) {
    const { user } = await requireSession()
    const role = toUserRole(user.role)
    const [avatar, emailChange, query] = await Promise.all([
        users.getUserAvatar(user.id),
        users.getEmailChange(user.id),
        searchParams,
    ])
    const pendingEmail = emailChange?.pendingEmail ?? null

    return (
        <ProfileFormProvider defaultName={user.name}>
            <PageHeader className="justify-between">
                <PageHeaderTitle>Profil</PageHeaderTitle>
                <ProfileSaveActions />
            </PageHeader>
            <PageContent>
                <div className="mx-auto flex w-full max-w-160 flex-col gap-8">
                    <EmailChangeNotice
                        status={
                            typeof query.emailChange === 'string' ? query.emailChange : undefined
                        }
                        error={typeof query.error === 'string' ? query.error : undefined}
                        pendingEmail={pendingEmail}
                    />

                    <SettingsSection title="Profil">
                        <AvatarField
                            name={user.name}
                            email={user.email}
                            image={user.image ?? null}
                            current={
                                avatar
                                    ? {
                                          url: getFileUrl(avatar.file, AVATAR_PREVIEW),
                                          crop: avatar.crop,
                                          dimensions:
                                              avatar.file.width && avatar.file.height
                                                  ? {
                                                        width: avatar.file.width,
                                                        height: avatar.file.height,
                                                    }
                                                  : null,
                                      }
                                    : null
                            }
                        />
                        <div className="grid gap-4 p-4 sm:grid-cols-2">
                            <ProfileNameField />
                            <EmailField email={user.email} pendingEmail={pendingEmail} />
                        </div>
                    </SettingsSection>

                    <SettingsSection title="Účet">
                        <SettingsRow
                            title="Role"
                            description={ROLE_DESCRIPTIONS[role]}
                            actions={<Badge variant="secondary">{ROLE_LABELS[role]}</Badge>}
                        />
                        <SettingsRow
                            title="Poslední přihlášení"
                            actions={
                                <span className="text-sm text-muted-foreground tabular-nums">
                                    {user.lastLoginAt
                                        ? siteDate.formatDateTime(user.lastLoginAt)
                                        : 'Nikdy'}
                                </span>
                            }
                        />
                    </SettingsSection>

                    <SettingsSection title="Zabezpečení">
                        <SettingsRow
                            title="Heslo"
                            description="Po změně se odhlásíte na ostatních zařízeních."
                            actions={<ChangePasswordDialog />}
                        />
                    </SettingsSection>
                </div>
            </PageContent>
        </ProfileFormProvider>
    )
}
