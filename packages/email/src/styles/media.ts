import { Viewports } from './viewports'

/**
 * Dotazy pro `<style>` v hlavičce e-mailu. Na rozdíl od webu v `px`: klienti mívají vlastní
 * velikost písma a zlom v `em` by se posunul. Inline styly jsou pro široký sloupec, `mediumDown`
 * je na telefonu přepíše (s `!important`, jinak inline styl vyhraje).
 */
export const Media = {
    mediumUp: `screen and (min-width: ${Viewports.medium}px)`,
    mediumDown: `screen and (max-width: ${Viewports.medium - 1}px)`,
} as const

export type MediaQuery = keyof typeof Media
