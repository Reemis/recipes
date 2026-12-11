import type { CSSProperties } from 'react'

import { gutterStyles } from '../../components/Container/Container.styles'
import { autoLinkStyles } from '../../styles/compat'
import { vars } from '../../styles/theme'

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
 */
export const head = autoLinkStyles + gutterStyles
