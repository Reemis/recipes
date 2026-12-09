/**
 * Téma e-mailů. Hodnoty v px, ne v `rem`: klienti kořenovou velikost písma nedrží a e-mail má
 * pevný sloupec 600 px. Průsvitné barvy jsou předmíchané na plné, Outlook pro Windows `rgba()` neumí.
 */
export const vars = {
    color: {
        black: '#1A1A1A',
        white: '#FFFFFF',
        softWhite: '#F6F6F4',
        brand: '#F22E39',
        /** `black` s krytím 5 % na bílé, podklad informačního boxu a šedého štítku. */
        black5: '#F4F4F4',
        /** `black` s krytím 10 % na bílé, dělicí linka. */
        black10: '#E8E8E8',
        /** `black` s krytím 60 % na bílé, doplňující text. */
        black60: '#767676',
        /** `black` s krytím 70 % na bílé, text v informačním boxu. */
        black70: '#5F5F5F',
    },
    /** Systémová písma, vypadají stejně ve všech klientech. */
    font: {
        body: 'Arial, Helvetica, sans-serif',
    },
    fontSize: {
        xs: '12px',
        xsAlt: '13px',
        sm: '15px',
    },
    headings: {
        md: '28px',
    },
    fontWeight: {
        regular: 400,
        bold: 700,
    },
} as const

/** Mezery mezi bloky (`Stack`). Jméno = počet px. */
export const Gaps = [10, 25] as const

export type Gap = (typeof Gaps)[number]

/** Šířka sloupce e-mailu a vodorovné odsazení obsahu. */
export const Sizes = {
    container: 600,
    gutter: 50,
    /** Odsazení na úzkém displeji (`head` v `EmailShell.styles.ts`). */
    gutterMobile: 25,
} as const
