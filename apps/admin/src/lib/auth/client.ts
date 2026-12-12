import { createAuthClient } from 'better-auth/react'

export const { signIn, signOut, requestPasswordReset, resetPassword, changePassword } =
    createAuthClient()
