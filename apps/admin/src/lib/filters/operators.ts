import type { Operator } from './types'

/** Jedna hodnota na záznamu: skupina, stav, autor. */
export const ENTITY_OPERATORS: readonly Operator[] = [
    { value: '=', description: 'je', default: true },
    { value: '!=', description: 'není' },
    { value: '||', description: 'je jeden z' },
    { value: '!||', description: 'není žádný z' },
]

/** Více hodnot na záznamu: štítky, kategorie. */
export const MULTI_SELECT_OPERATORS: readonly Operator[] = [
    { value: '||', description: 'obsahuje některý z', default: true },
    { value: '&&', description: 'obsahuje všechny z' },
    { value: '!||', description: 'neobsahuje žádný z' },
]

export const SINGLE_SELECT_OPERATORS: readonly Operator[] = [
    { value: '=', description: 'je', default: true },
    { value: '!=', description: 'není' },
]

export const DATE_OPERATORS: readonly Operator[] = [
    { value: '<', description: 'před', default: true },
    { value: '>', description: 'po' },
    { value: '=', description: 'je' },
    { value: '><', description: 'mezi' },
]

/** Rozsah `><` je včetně obou mezí. */
export const NUMBER_OPERATORS: readonly Operator[] = [
    { value: '=', description: 'je', default: true },
    { value: '!=', description: 'není' },
    { value: '>', description: 'větší než' },
    { value: '>=', description: 'alespoň' },
    { value: '<', description: 'menší než' },
    { value: '<=', description: 'nejvýše' },
    { value: '><', description: 'mezi' },
]

/** Přidávají se k ostatním u polí, která můžou být prázdná. */
export const PRESENCE_OPERATORS: readonly Operator[] = [
    { value: 'is-set', description: 'je vyplněno', noValue: true },
    { value: 'is-empty', description: 'není vyplněno', noValue: true },
]

/** Zástupná hodnota operátorů bez hodnoty, prázdný token by se zahodil jako nehotový. */
export const PRESENCE_VALUE = '∅'
