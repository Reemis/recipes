export const UNIT_IDS = [
    'g',
    'dkg',
    'kg',
    'ml',
    'dl',
    'l',
    'teaspoon',
    'tablespoon',
    'cup',
    'piece',
    'clove',
    'cube',
    'slice',
    'bunch',
    'package',
    'can',
    'pinch',
    'to-taste',
    'for-greasing',
] as const

export type UnitId = (typeof UNIT_IDS)[number]

/** Tvary podle počtu: 1 lžíce, 2 lžíce, 0,5 lžíce, 5 lžic. */
type UnitForms = Record<'one' | 'few' | 'many' | 'other', string>

type Unit = {
    /** Základ převodu: gram nebo mililitr. Bez něj se jednotka převést nedá. */
    base?: 'g' | 'ml'
    /** Kolik základu je v jedné jednotce. */
    factor?: number
    /** Text, když se neskloňuje (zkratka, „dle chuti“). */
    label?: string
    forms?: UnitForms
}

const forms = (one: string, few: string, many: string, other: string): UnitForms => ({
    one,
    few,
    many,
    other,
})

export const UNITS: Record<UnitId, Unit> = {
    g: { base: 'g', factor: 1, label: 'g' },
    dkg: { base: 'g', factor: 10, label: 'dkg' },
    kg: { base: 'g', factor: 1000, label: 'kg' },
    ml: { base: 'ml', factor: 1, label: 'ml' },
    dl: { base: 'ml', factor: 100, label: 'dl' },
    l: { base: 'ml', factor: 1000, label: 'l' },
    teaspoon: {
        base: 'ml',
        factor: 5,
        forms: forms('lžička', 'lžičky', 'lžičky', 'lžiček'),
    },
    tablespoon: { base: 'ml', factor: 15, forms: forms('lžíce', 'lžíce', 'lžíce', 'lžic') },
    cup: { base: 'ml', factor: 250, forms: forms('hrnek', 'hrnky', 'hrnku', 'hrnků') },
    piece: { forms: forms('kus', 'kusy', 'kusu', 'kusů') },
    clove: { forms: forms('stroužek', 'stroužky', 'stroužku', 'stroužků') },
    cube: { forms: forms('kostka', 'kostky', 'kostky', 'kostek') },
    slice: { forms: forms('plátek', 'plátky', 'plátku', 'plátků') },
    bunch: { forms: forms('svazek', 'svazky', 'svazku', 'svazků') },
    package: { forms: forms('balení', 'balení', 'balení', 'balení') },
    can: { forms: forms('konzerva', 'konzervy', 'konzervy', 'konzerv') },
    pinch: { forms: forms('špetka', 'špetky', 'špetky', 'špetek') },
    'to-taste': { label: 'dle chuti' },
    'for-greasing': { label: 'na potření' },
}
