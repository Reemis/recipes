import 'server-only'

import { db, rateLimits, sql } from '@repo/db'

/**
 * Započítá pokus a vrátí, jestli je klíč nad limitem (`max` pokusů za `windowMs`). Okno začíná
 * prvním pokusem a po uplynutí se počítá znovu. Jeden atomický dotaz, souběžné pokusy se nesečtou
 * špatně. Tabulku sdílí s better-auth, klíče aplikace mají vlastní předponu.
 */
export const hitRateLimit = async (key: string, max: number, windowMs: number) => {
    const now = Date.now()
    const windowStart = now - windowMs
    const [row] = await db
        .insert(rateLimits)
        .values({ key, count: 1, lastRequest: now })
        .onConflictDoUpdate({
            target: rateLimits.key,
            set: {
                count: sql`case when ${rateLimits.lastRequest} < ${windowStart} then 1 else ${rateLimits.count} + 1 end`,
                lastRequest: sql`case when ${rateLimits.lastRequest} < ${windowStart} then ${now} else ${rateLimits.lastRequest} end`,
            },
        })
        .returning({ count: rateLimits.count })

    return (row?.count ?? 0) > max
}
