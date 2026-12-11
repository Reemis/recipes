// Úpravy pro konkrétní e-mailové klienty (Outlook, Apple Mail, Gmail).

/**
 * Pevné řádkování v Outlooku pro Windows. Bez něj jádro Wordu řádek „nafoukne“ podle písma
 * a menší `line-height` ignoruje. React vlastnost vypíše jako `mso-line-height-rule`.
 */
export const msoLineHeight = { msoLineHeightRule: 'exactly' }

/**
 * Odkazy, které klient udělá sám z čísla, adresy nebo domény, dostanou barvu a písmo textu kolem.
 * Apple Mail je značí `x-apple-data-detectors`, proto `!important`. Gmail (`u + #body`, potřebuje
 * `id="body"` na `Body`) a Outlook na webu (`#MessageViewBody`) jdou zachytit jen přes všechny
 * odkazy, tam bez `!important`, aby vlastní odkazy s inline stylem (tlačítka) zůstaly, jak jsou.
 */
export const autoLinkStyles = `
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
`
