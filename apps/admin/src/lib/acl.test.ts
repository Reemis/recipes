import { describe, expect, it } from 'vitest'

import { defineAbilityFor, subject, toUserRole } from './acl'

const ME = '01900000-0000-7000-8000-000000000001'
const OTHER = '01900000-0000-7000-8000-000000000002'

describe('Superadmin', () => {
    const ability = defineAbilityFor({ id: ME, role: 'SUPERADMIN' })

    it('smí u uživatelů vše', () => {
        expect(ability.can('read', 'User')).toBe(true)
        expect(ability.can('create', 'User')).toBe(true)
        expect(ability.can('update', 'User')).toBe(true)
        expect(ability.can('delete', 'User')).toBe(true)
    })

    it('upraví cizí roli, heslo i deaktivaci', () => {
        const other = subject('User', { id: OTHER })

        expect(ability.can('update', other, 'role')).toBe(true)
        expect(ability.can('update', other, 'password')).toBe(true)
        expect(ability.can('update', other, 'deletedAt')).toBe(true)
    })

    it('u sebe změní jméno, ale ne roli, heslo ani deaktivaci', () => {
        const self = subject('User', { id: ME })

        expect(ability.can('update', self, 'name')).toBe(true)
        expect(ability.can('update', self, 'role')).toBe(false)
        expect(ability.can('update', self, 'password')).toBe(false)
        expect(ability.can('update', self, 'deletedAt')).toBe(false)
    })
})

describe('Admin', () => {
    const ability = defineAbilityFor({ id: ME, role: 'ADMIN' })

    it('uživatele jen čte', () => {
        expect(ability.can('read', 'User')).toBe(true)
        expect(ability.can('create', 'User')).toBe(false)
        expect(ability.can('update', 'User')).toBe(false)
        expect(ability.can('delete', 'User')).toBe(false)
    })
    it('neupraví žádný konkrétní záznam, ani sebe', () => {
        expect(ability.can('update', subject('User', { id: OTHER }), 'name')).toBe(false)
        expect(ability.can('update', subject('User', { id: ME }), 'name')).toBe(false)
        expect(ability.can('read', subject('User', { id: OTHER }))).toBe(true)
    })
})

describe('toUserRole', () => {
    it('neznámou nebo chybějící roli bere jako nejnižší', () => {
        expect(toUserRole('SUPERADMIN')).toBe('SUPERADMIN')
        expect(toUserRole('ADMIN')).toBe('ADMIN')
        expect(toUserRole('superadmin')).toBe('ADMIN')
        expect(toUserRole('')).toBe('ADMIN')
        expect(toUserRole(null)).toBe('ADMIN')
        expect(toUserRole(undefined)).toBe('ADMIN')
    })
})
