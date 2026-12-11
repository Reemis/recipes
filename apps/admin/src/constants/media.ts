import { Viewports } from './viewports'

/** Dotazy pro `useMediaQuery`. `…Up` odpovídá třídě Tailwindu (`mdUp` = `md:`), `…Down` je pod zlomem. */
export const Media = {
    smUp: `(min-width: ${Viewports.sm / 16}rem)`,
    mdUp: `(min-width: ${Viewports.md / 16}rem)`,
    lgUp: `(min-width: ${Viewports.lg / 16}rem)`,
    xlUp: `(min-width: ${Viewports.xl / 16}rem)`,
    '2xlUp': `(min-width: ${Viewports['2xl'] / 16}rem)`,

    smDown: `(max-width: ${(Viewports.sm - 1) / 16}rem)`,
    mdDown: `(max-width: ${(Viewports.md - 1) / 16}rem)`,
    lgDown: `(max-width: ${(Viewports.lg - 1) / 16}rem)`,
    xlDown: `(max-width: ${(Viewports.xl - 1) / 16}rem)`,
    '2xlDown': `(max-width: ${(Viewports['2xl'] - 1) / 16}rem)`,

    reducedMotion: '(prefers-reduced-motion: reduce)',
} as const

export type MediaQuery = keyof typeof Media
