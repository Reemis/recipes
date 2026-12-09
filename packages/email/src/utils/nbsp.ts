import { Children, type ReactNode } from 'react'

const spaceRegex = /(\s|\(|>|[0-9])([aiueoksvzAIUEOKSVZ]|[0-9])\s/g
const startRegex = /^([aiueoksvzAIUEOKSVZ]|[0-9])\s/g
const doubleSpaceRegex = /(\s)([aiueoksvzAIUEOKSVZ]|[0-9])\s([aiueoksvzAIUEOKSVZ]|[0-9])\s/g
const ordinalRegex = /(\d\.)\s(\w)/g
/** „e-mail“: za spojovníkem nezalomit, slovo by se rozpadlo na dva řádky. */
const hyphenRegex = /\be-mail/g

/** Jednopísmenné předložky a spojky (v, k, s, z, a, i…) a čísla nezůstanou na konci řádku. */
export const nbsp = (text: string) =>
    text
        .replace(startRegex, '$1\u00a0')
        .replace(doubleSpaceRegex, '$1$2\u00a0$3\u00a0')
        .replace(spaceRegex, '$1$2\u00a0')
        .replace(ordinalRegex, '$1\u00a0$2')
        .replace(hyphenRegex, 'e-\u2060mail')

/** `nbsp` jen na textové děti, prvky (odkaz, tučné) nechá být. */
export const withNbsp = (children: ReactNode) =>
    Children.map(children, child => (typeof child === 'string' ? nbsp(child) : child))
