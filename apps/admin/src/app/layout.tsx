import type { ReactNode } from 'react'

import type { Metadata } from 'next'

import './globals.css'

export const metadata: Metadata = {
    title: 'Recepty – administrace',
    robots: { index: false, follow: false },
}

export default function RootLayout({ children }: { children: ReactNode }) {
    return (
        <html lang="cs">
            <body className="antialiased">{children}</body>
        </html>
    )
}
