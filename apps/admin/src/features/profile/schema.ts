import * as z from 'zod'

import { confirmPasswordError, nameSchema, passwordSchema } from '@/lib/schemas'

export const updateProfileSchema = z.object({
    name: nameSchema,
})
export type UpdateProfileData = z.infer<typeof updateProfileSchema>

export const changePasswordSchema = z
    .object({
        currentPassword: z.string().min(1, 'Zadejte současné heslo'),
        newPassword: passwordSchema,
        confirmPassword: z.string().min(1, 'Potvrďte heslo'),
    })
    .refine(data => data.newPassword === data.confirmPassword, confirmPasswordError)
export type ChangePasswordData = z.infer<typeof changePasswordSchema>
