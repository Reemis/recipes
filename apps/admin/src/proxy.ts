import { getSessionCookie } from 'better-auth/cookies'
import { NextResponse, type NextRequest } from 'next/server'

import { AUTH_PATHS, urls } from '@/lib/urls'

// Kontroluje jen přítomnost cookie. Platnost session ověřují layouty, jinak by
// propadlá cookie na /login způsobila nekonečné přesměrování.
export const proxy = (request: NextRequest) => {
    const { pathname, search } = request.nextUrl

    if (AUTH_PATHS.includes(pathname) || getSessionCookie(request)) {
        return NextResponse.next()
    }

    const loginUrl = new URL(urls.login(), request.url)
    loginUrl.searchParams.set('callbackUrl', pathname + search)

    return NextResponse.redirect(loginUrl)
}

export const config = {
    matcher: ['/((?!api/|_next/|email/|favicon.ico).*)'],
}
