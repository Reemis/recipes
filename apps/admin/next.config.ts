import { config } from 'dotenv'
import type { NextConfig } from 'next'

config({ path: '../../.env', quiet: true })

const nextConfig: NextConfig = {
    // `next dev` jinak zakládá AGENTS.md s instrukcemi pro AI agenty.
    agentRules: false,
    reactCompiler: true,
    transpilePackages: [
        '@repo/data-access',
        '@repo/date',
        '@repo/db',
        '@repo/email',
        '@repo/files',
        '@repo/hooks',
    ],
    experimental: {
        agentUpgrade: false,
    },
}

export default nextConfig
