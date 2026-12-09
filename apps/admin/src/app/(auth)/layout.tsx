import type { ReactNode } from 'react'

import { redirect } from 'next/navigation'

import { Card, CardContent } from '@/components/ui/card'
import { getServerSession } from '@/lib/auth/session'
import { urls } from '@/lib/urls'

export default async function AuthLayout({ children }: { children: ReactNode }) {
    if (await getServerSession()) {
        redirect(urls.dashboard())
    }

    return (
        <div className="bg-muted relative flex min-h-screen items-center justify-center overflow-hidden px-4">
            <div
                className="absolute inset-0 bg-[linear-gradient(to_right,currentColor_1px,transparent_1px),linear-gradient(to_bottom,currentColor_1px,transparent_1px)] bg-size-[40px_40px] opacity-[0.03]"
                aria-hidden="true"
            />
            <div
                className="bg-brand/5 absolute top-1/3 left-1/2 size-125 -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
                aria-hidden="true"
            />

            <Card className="bg-card/80 relative w-full max-w-md rounded-2xl py-10 shadow-xl shadow-black/5 backdrop-blur-sm">
                <CardContent>{children}</CardContent>
            </Card>
        </div>
    )
}
