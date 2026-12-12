import * as z from 'zod'

export const idSchema = z.uuid('Neplatné ID')

export const emailSchema = z.email('Neplatný formát e-mailu')

export const nameSchema = z
    .string()
    .trim()
    .min(2, 'Jméno musí mít alespoň 2 znaky')
    .max(100, 'Jméno může mít nejvýš 100 znaků')

// Horní mez odpovídá `maxPasswordLength` v better-auth.
export const passwordSchema = z
    .string()
    .min(8, 'Heslo musí mít alespoň 8 znaků')
    .max(128, 'Heslo může mít nejvýš 128 znaků')

export const confirmPasswordError = { error: 'Hesla se neshodují', path: ['confirmPassword'] }
