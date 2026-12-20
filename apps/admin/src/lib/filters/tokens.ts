import { isIsoDate } from '@repo/date'

import { siteDate } from '@/lib/date'
import { toSearchText } from '@/lib/search'

import { parseNumberValue } from './number'
import { PRESENCE_VALUE } from './operators'
import type { Operator, Token, TokenConfig } from './types'

const numberFormat = new Intl.NumberFormat('cs', { maximumFractionDigits: 20 })
const collator = new Intl.Collator('cs')

let createdCount = 0

export const isMultiSelectOperator = (operator: string | null) =>
    operator === '||' || operator === '&&' || operator === '!||' || operator === '><'

export const getDefaultOperator = (config: TokenConfig): Operator | undefined =>
    config.operators?.find(operator => operator.default) ?? config.operators?.[0]

export const isValuelessOperator = (config: TokenConfig | undefined, operator: string | null) =>
    config?.operators?.some(item => item.value === operator && item.noValue) ?? false

/** Prázdný token s výchozím operátorem, hodnotu doplní uživatel. */
export const createToken = (config: TokenConfig): Token => {
    const operator = getDefaultOperator(config)?.value ?? null
    createdCount += 1

    const emptyValue = isMultiSelectOperator(operator) ? [] : ''

    return {
        id: `new-${createdCount}`,
        type: config.type,
        operator,
        value: isValuelessOperator(config, operator) ? PRESENCE_VALUE : emptyValue,
    }
}

export const isTokenComplete = ({ type, operator, value }: Token) => {
    if (type === 'term') {
        return typeof value === 'string' && value.trim() !== ''
    }

    if (operator === '><') {
        return Array.isArray(value) && value.length === 2
    }

    return Boolean(operator) && value.length > 0
}

export const getCompleteTokens = (tokens: readonly Token[]) => tokens.filter(isTokenComplete)

/** Přechod mezi jednou a více hodnotami nechá, co jde. */
export const convertValueForOperator = (
    operator: string | null,
    value: string | string[],
): string | string[] => {
    if (isMultiSelectOperator(operator)) {
        return Array.isArray(value) ? value : [value].filter(Boolean)
    }

    return Array.isArray(value) ? (value[0] ?? '') : value
}

export const getOperatorDisplay = (operator: string | null, config: TokenConfig) =>
    config.operators?.find(item => item.value === operator)?.description ?? ''

const formatValue = (value: string, config: TokenConfig) => {
    const option = config.options?.find(item => item.value === value)

    if (option) {
        return option.title
    }

    if (config.valueInputType === 'number') {
        const number = parseNumberValue(value)

        return number === null
            ? value
            : [numberFormat.format(number), config.suffix].filter(Boolean).join(' ')
    }

    if (config.valueInputType === 'date') {
        return isIsoDate(value) ? siteDate.formatDate(value) : value
    }

    return value
}

export const getValueDisplay = ({ value, operator }: Token, config: TokenConfig) =>
    [value]
        .flat()
        .map(item => formatValue(item, config))
        .join(operator === '><' ? ' – ' : ', ')

export const filterByLabel = <Item>(
    items: readonly Item[],
    query: string,
    getLabel: (item: Item) => string,
) => items.filter(item => toSearchText(getLabel(item)).includes(toSearchText(query)))

/** Typy do nabídky podle abecedy, volné hledání na konci. Bez skrytých a už použitých `unique`. */
export const getAvailableTokenTypes = (
    configs: readonly TokenConfig[],
    tokens: readonly Token[],
): TokenConfig[] =>
    configs
        .filter(
            config =>
                !config.hidden &&
                !(config.unique && tokens.some(token => token.type === config.type)),
        )
        .sort(
            (a, b) =>
                Number(a.type === 'term') - Number(b.type === 'term') ||
                collator.compare(a.title, b.title),
        )
