import type { CSSProperties } from 'react'

/**
 * Rozměry loga v e-mailu. PNG je ve trojnásobku kvůli ostrosti na retině a kolem loga má bílý
 * obrys 2 px: na bílém sloupci není vidět, v tmavém režimu klienta drží černé logo čitelné.
 */
export const LOGO_WIDTH = 144
export const LOGO_HEIGHT = 44

export const base = {
    padding: '40px 0 30px',
} satisfies CSSProperties

export const logo = {
    display: 'block',
    width: `${LOGO_WIDTH}px`,
    height: `${LOGO_HEIGHT}px`,
} satisfies CSSProperties
