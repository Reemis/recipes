import { defineConfig } from 'vitest/config'

// Zóna procesu záměrně jiná než zóna aplikace: výsledek nesmí záviset na tom,
// kde test (nebo server) běží.
export default defineConfig({
    test: {
        env: { TZ: 'America/New_York' },
    },
})
