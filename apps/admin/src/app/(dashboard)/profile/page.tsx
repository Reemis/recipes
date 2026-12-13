import type { Metadata } from 'next'

import { users } from '@repo/data-access'
import { getFileUrl } from '@repo/files'

import { PageContent } from '@/components/layout/page-content'
import { PageHeader, PageHeaderTitle } from '@/components/layout/page-header'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { AvatarField } from '@/features/profile/components/avatar-field'
import { ChangePasswordForm } from '@/features/profile/components/change-password-form'
import { ProfileForm } from '@/features/profile/components/profile-form'
import { ROLE_LABELS, toUserRole } from '@/lib/acl'
import { requireSession } from '@/lib/auth/session'
import { siteDate } from '@/lib/date'

export const metadata: Metadata = {
    title: 'Profil',
}

/** Náhled stávající fotky pro úpravu výřezu, výřez je v procentech, takže sedí i na zmenšenině. */
const AVATAR_PREVIEW = { width: 1024, height: 1024 }

export default async function ProfilePage() {
    const { user } = await requireSession()
    const avatar = await users.getUserAvatar(user.id)

    return (
        <>
            <PageHeader>
                <PageHeaderTitle>Profil</PageHeaderTitle>
            </PageHeader>
            <PageContent className="max-w-2xl">
                <Card>
                    <CardHeader>
                        <CardTitle>Základní údaje</CardTitle>
                        <CardDescription>
                            Fotka a jméno, které vidí ostatní v administraci
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-6">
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

                        <dl className="grid gap-4 text-sm sm:grid-cols-2">
                            <div>
                                <dt className="font-medium">Role</dt>
                                <dd className="mt-1">
                                    <Badge variant="secondary">
                                        {ROLE_LABELS[toUserRole(user.role)]}
                                    </Badge>
                                </dd>
                            </div>
                            <div>
                                <dt className="font-medium">Poslední přihlášení</dt>
                                <dd className="text-muted-foreground mt-1">
                                    {user.lastLoginAt
                                        ? siteDate.formatDateTime(user.lastLoginAt)
                                        : 'Nikdy'}
                                </dd>
                            </div>
                        </dl>

                        <ProfileForm defaultName={user.name} />
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Změna hesla</CardTitle>
                        <CardDescription>
                            Po změně se odhlásíte na ostatních zařízeních.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <ChangePasswordForm />
                    </CardContent>
                </Card>
            </PageContent>
        </>
    )
}
