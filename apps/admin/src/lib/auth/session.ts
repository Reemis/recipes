import 'server-only'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'

import { urls } from '@/lib/urls'

import { auth } from './config'

export const getServerSession = async () => auth.api.getSession({ headers: await headers() })

export const requireSession = async () => {
    const session = await getServerSession()

    if (!session) {
        redirect(urls.login())
    }

    return session
}
