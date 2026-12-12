import * as z from 'zod'

import { confirmPasswordError, emailSchema, nameSchema, passwordSchema } from '@/lib/schemas'

export const loginSchema = z.object({
    email: emailSchema,
    password: z.string().min(1, 'Heslo je povinné'),
    rememberMe: z.boolean(),
})

export type LoginFormData = z.infer<typeof loginSchema>

export const forgotPasswordSchema = z.object({
    email: emailSchema,
})

export type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>

export const resetPasswordSchema = z
    .object({
        password: passwordSchema,
        confirmPassword: z.string().min(1, 'Potvrďte heslo'),
    })
    .refine(data => data.password === data.confirmPassword, confirmPasswordError)

export type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>

export const activateAccountSchema = z
    .object({
        token: z.string().min(1, 'Chybí token pozvánky'),
        name: nameSchema,
        password: passwordSchema,
        confirmPassword: z.string().min(1, 'Potvrďte heslo'),
    })
    .refine(data => data.password === data.confirmPassword, confirmPasswordError)

export type ActivateAccountData = z.infer<typeof activateAccountSchema>
