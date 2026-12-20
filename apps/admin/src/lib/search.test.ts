import { expect, it } from 'vitest'

import { toSearchText } from './search'

it('sjednotí diakritiku, velikost písmen a okraje', () => {
    expect(toSearchText(' Žampiony ČERSTVÉ ')).toBe('zampiony cerstve')
})
