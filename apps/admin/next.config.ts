import { config } from 'dotenv'
import type { NextConfig } from 'next'

config({ path: '../../.env', quiet: true })

const nextConfig: NextConfig = {
    // `next dev` jinak zakládá AGENTS.md s instrukcemi pro AI agenty.
    agentRules: false,
    reactCompiler: true,
    transpilePackages: ['@repo/db', '@repo/email'],
    experimental: {
        agentUpgrade: false,
    },
}

export default nextConfig
