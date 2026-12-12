import { resolve } from 'node:path'

import { defineConfig } from 'vitest/config'

const dir = import.meta.dirname

export default defineConfig({
    test: {
        environment: 'node',
        include: ['src/**/*.test.ts'],
    },
    resolve: {
        alias: [
            // Skutečný `server-only` mimo Next.js vyhazuje.
            { find: 'server-only', replacement: resolve(dir, 'test/empty-module.ts') },
            { find: /^@\/(.*)$/, replacement: `${resolve(dir, 'src')}/$1` },
        ],
    },
})
