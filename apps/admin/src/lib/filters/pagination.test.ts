import { expect, it } from 'vitest'

import { getPageNumbers, parsePageSize } from './pagination'

it.each([
    [1, 1, [1]],
    [4, 7, [1, 2, 3, 4, 5, 6, 7]],
    [1, 13, [1, 2, 3, 4, 5, null, 13]],
    [4, 13, [1, 2, 3, 4, 5, null, 13]],
    [5, 13, [1, null, 4, 5, 6, null, 13]],
    [9, 13, [1, null, 8, 9, 10, null, 13]],
    [10, 13, [1, null, 9, 10, 11, 12, 13]],
    [13, 13, [1, null, 9, 10, 11, 12, 13]],
])('stránka %i z %i', (page, pageCount, expected) => {
    expect(getPageNumbers(page, pageCount)).toEqual(expected)
})

it('velikost stránky bere jen z nabídky', () => {
    expect(parsePageSize('250')).toBe(250)
    expect(parsePageSize('all')).toBe('all')
    expect(parsePageSize('99999')).toBe(50)
    expect(parsePageSize(null, 100)).toBe(100)
})
