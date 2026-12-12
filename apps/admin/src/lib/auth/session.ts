import 'server-only'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'

import { urls } from '@/lib/urls'

import { auth } from './config'

export const getServerSession = async () => {
    const session = await auth.api.getSession({ headers: await headers() })

    // Deaktivace session maže. Tohle pokryje přihlášení, které proběhlo souběžně s deaktivací.
    if (session?.user.deletedAt) {
        return null
    }

    return session
}

export const requireSession = async () => {
    const session = await getServerSession()

    if (!session) {
        redirect(urls.login())
    }

    return session
}
