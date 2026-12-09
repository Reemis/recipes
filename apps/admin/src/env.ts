import * as z from 'zod'

import { createEnv } from '@t3-oss/env-nextjs'

export const env = createEnv({
    server: {
        BETTER_AUTH_SECRET: z.string().min(32),
    },
    client: {
        NEXT_PUBLIC_ADMIN_URL: z.url(),
    },
    runtimeEnv: {
        BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
        NEXT_PUBLIC_ADMIN_URL: process.env.NEXT_PUBLIC_ADMIN_URL,
    },
})
