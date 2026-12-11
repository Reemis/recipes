// Výchozí zlomy Tailwindu (`sm:`, `md:`…), ať JS přepíná na stejné šířce jako třídy v CSS.
export const Viewports = {
    sm: 640,
    md: 768,
    lg: 1024,
    xl: 1280,
    '2xl': 1536,
} as const

export type ViewportSize = keyof typeof Viewports
