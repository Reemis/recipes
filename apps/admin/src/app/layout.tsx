import type { ReactNode } from 'react'

import type { Metadata } from 'next'
import { Inter } from 'next/font/google'

import { cn } from '@/lib/utils'

import './globals.css'

const inter = Inter({ subsets: ['latin', 'latin-ext'], variable: '--font-sans' })

export const metadata: Metadata = {
    title: { default: 'Administrace receptů', template: '%s | Recepty' },
    robots: { index: false, follow: false },
}

export default function RootLayout({ children }: { children: ReactNode }) {
    return (
        <html lang="cs" className={cn('font-sans', inter.variable)}>
            <body className="antialiased">{children}</body>
        </html>
    )
}
