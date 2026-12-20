import * as z from 'zod'

import { emailSchema, nameSchema, passwordSchema } from '@/lib/schemas'

export const updateProfileSchema = z.object({
    name: nameSchema,
})
export type UpdateProfileData = z.infer<typeof updateProfileSchema>

/** Změna hesla má dva kroky, každý je vlastní formulář. */
export const verifyPasswordSchema = z.object({
    currentPassword: z.string().min(1, 'Zadejte současné heslo'),
})
export type VerifyPasswordData = z.infer<typeof verifyPasswordSchema>

export const newPasswordSchema = z.object({ newPassword: passwordSchema })
export type NewPasswordData = z.infer<typeof newPasswordSchema>

export const changeEmailSchema = z.object({
    newEmail: z.string().trim().toLowerCase().pipe(emailSchema),
    password: z.string().min(1, 'Zadejte heslo'),
})
export type ChangeEmailData = z.input<typeof changeEmailSchema>
