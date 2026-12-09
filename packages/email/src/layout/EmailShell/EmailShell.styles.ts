import type { CSSProperties } from 'react'

import { Sizes, vars } from '../../styles/theme'

/** Podklad kolem sloupce. `margin` jen kvůli vynulování výchozího okraje `<body>`. */
export const body = {
    margin: 0,
    padding: '55px 0 80px',
    fontFamily: vars.font.body,
    color: vars.color.black,
    backgroundColor: vars.color.softWhite,
} satisfies CSSProperties

/**
 * CSS do `<head>` pro to, co inline zapsat nejde. Jen vylepšení: Gmail u některých účtů
 * a při přeposlání `<style>` zahodí, e-mail musí fungovat i bez něj.
 *
 * - Odkazy, které klient udělá sám z čísla, adresy nebo domény, dostanou barvu a písmo textu
 *   kolem. Apple Mail je značí `x-apple-data-detectors`, proto `!important`. Gmail (`u + #body`)
 *   a Outlook na webu (`#MessageViewBody`) jdou zachytit jen přes všechny odkazy, tam bez
 *   `!important`, aby vlastní odkazy s inline stylem (tlačítka) zůstaly, jak jsou.
 * - Užší odsazení obsahu na telefonu (třída `email-content`).
 */
export const head = `
    a[x-apple-data-detectors] {
        color: inherit !important;
        text-decoration: none !important;
        font-size: inherit !important;
        font-family: inherit !important;
        font-weight: inherit !important;
        line-height: inherit !important;
    }
    u + #body a, #MessageViewBody a {
        color: inherit;
        text-decoration: none;
        font-size: inherit;
        font-family: inherit;
        font-weight: inherit;
        line-height: inherit;
    }
    @media (max-width: 480px) {
        .email-content {
            padding-left: ${Sizes.gutterMobile}px !important;
            padding-right: ${Sizes.gutterMobile}px !important;
        }
    }
`
