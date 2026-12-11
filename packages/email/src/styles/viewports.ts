/**
 * Zlomy e-mailu. Sloupec má pevně 600 px, takže stačí jeden přechod: pod `medium` užší
 * odsazení pro telefon. Názvy jako na webu, hodnota vlastní.
 */
export const Viewports = {
    small: 0,
    medium: 540,
} as const

export type ViewportSize = keyof typeof Viewports
