import * as z from 'zod'

import { createEnv } from '@t3-oss/env-nextjs'

export const env = createEnv({
    server: {
        BETTER_AUTH_SECRET: z.string().min(32),
        FILES_STORAGE_DIR: z.string().min(1).optional(),
    },
    client: {
        NEXT_PUBLIC_ADMIN_URL: z.url(),
    },
    runtimeEnv: {
        BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
        FILES_STORAGE_DIR: process.env.FILES_STORAGE_DIR,
        NEXT_PUBLIC_ADMIN_URL: process.env.NEXT_PUBLIC_ADMIN_URL,
    },
})
