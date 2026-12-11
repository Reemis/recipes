import { createDateZone } from '@repo/date'

/** Datum a čas v zóně aplikace. Převody i formátování data jen přes tohle, ne `toLocaleDateString`. */
export const siteDate = createDateZone('Europe/Prague')
