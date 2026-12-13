import * as z from 'zod'

import { createEnv } from '@t3-oss/env-nextjs'

export const env = createEnv({
    server: {
        BETTER_AUTH_SECRET: z.string().min(32),
        APP_ENVIRONMENT: z.string().optional(),
        FILES_STORAGE_DIR: z.string().min(1).optional(),
    },
    client: {
        NEXT_PUBLIC_ADMIN_URL: z.url(),
    },
    runtimeEnv: {
        BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
        APP_ENVIRONMENT: process.env.APP_ENVIRONMENT,
        FILES_STORAGE_DIR: process.env.FILES_STORAGE_DIR,
        NEXT_PUBLIC_ADMIN_URL: process.env.NEXT_PUBLIC_ADMIN_URL,
    },
    // Bez složky by soubory v produkci skončily ve složce nasazení a další nasazení by je smazalo.
    createFinalSchema: (shape, isServer) =>
        z
            .object(shape)
            .refine(
                values =>
                    !isServer ||
                    values.APP_ENVIRONMENT !== 'production' ||
                    Boolean(values.FILES_STORAGE_DIR),
                {
                    error: 'V produkci je povinná proměnná FILES_STORAGE_DIR',
                    path: ['FILES_STORAGE_DIR'],
                },
            ),
})
