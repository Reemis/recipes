import * as z from 'zod'

import { USER_ROLES } from '@repo/db/schema'

import { emailSchema, idSchema, nameSchema } from '@/lib/schemas'

export const roleSchema = z.enum(USER_ROLES, 'Vyberte roli')

export const updateUserSchema = z.object({
    userId: idSchema,
    name: nameSchema,
    role: roleSchema,
})
export type UpdateUserData = z.infer<typeof updateUserSchema>

export const userIdSchema = z.object({
    userId: idSchema,
})

export const createInvitationSchema = z.object({
    email: emailSchema,
    role: roleSchema,
})
export type CreateInvitationData = z.infer<typeof createInvitationSchema>

export const invitationIdSchema = z.object({
    invitationId: idSchema,
})

export const updateInvitationRoleSchema = z.object({
    invitationId: idSchema,
    role: roleSchema,
})
export type UpdateInvitationRoleData = z.infer<typeof updateInvitationRoleSchema>
