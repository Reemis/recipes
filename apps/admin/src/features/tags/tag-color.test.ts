import { describe, expect, it } from 'vitest'

import { parseHexColor } from './tag-color'

describe('parseHexColor', () => {
    it.each([
        ['#1a2b3c', '#1a2b3c'],
        [' AABBCC ', '#aabbcc'],
        ['#AbC', '#aabbcc'],
    ])('převede %s na %s', (value, expected) => {
        expect(parseHexColor(value)).toBe(expected)
    })

    it.each(['', '#', '#12', '#12345', '#1234567', '#ggg', 'red'])('odmítne %s', value => {
        expect(parseHexColor(value)).toBeNull()
    })
})
