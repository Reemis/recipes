import type { ReactNode } from 'react'

import type { Metadata } from 'next'
import { ThemeProvider } from 'next-themes'
import { Inter } from 'next/font/google'

import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

import './globals.css'

const inter = Inter({ subsets: ['latin', 'latin-ext'], variable: '--font-sans' })

export const metadata: Metadata = {
    title: { default: 'Administrace receptů', template: '%s | Recepty' },
    robots: { index: false, follow: false },
}

export default function RootLayout({ children }: { children: ReactNode }) {
    return (
        // next-themes nastaví třídu `dark` na <html> skriptem ještě před hydratací.
        <html lang="cs" className={cn('font-sans', inter.variable)} suppressHydrationWarning>
            <body className="antialiased">
                <ThemeProvider attribute="class" disableTransitionOnChange>
                    <TooltipProvider>{children}</TooltipProvider>
                    <Toaster richColors position="bottom-right" />
                </ThemeProvider>
            </body>
        </html>
    )
}
