import { config } from 'dotenv'
import { defineConfig } from 'drizzle-kit'

config({ path: '../../.env', quiet: true })

if (!process.env.DATABASE_URL) {
    throw new Error('Chybí proměnná prostředí DATABASE_URL')
}

export default defineConfig({
    schema: './src/schema/index.ts',
    out: './drizzle',
    dialect: 'postgresql',
    migrations: { prefix: 'timestamp' },
    dbCredentials: {
        url: process.env.DATABASE_URL,
    },
})
