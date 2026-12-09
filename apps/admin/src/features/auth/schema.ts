import * as z from 'zod'

const emailSchema = z.email('Neplatný formát e-mailu')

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
        password: z.string().min(8, 'Heslo musí mít alespoň 8 znaků'),
        confirmPassword: z.string().min(1, 'Potvrďte heslo'),
    })
    .refine(data => data.password === data.confirmPassword, {
        error: 'Hesla se neshodují',
        path: ['confirmPassword'],
    })

export type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>
