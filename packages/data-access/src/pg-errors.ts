/** Kód chyby PostgreSQL. Drizzle původní chybu z `pg` zabalí do `cause`. */
const getPgErrorCode = (error: unknown): string | null => {
    if (!(error instanceof Error)) {
        return null
    }

    return 'code' in error && typeof error.code === 'string'
        ? error.code
        : getPgErrorCode(error.cause)
}

export const isUniqueViolation = (error: unknown) => getPgErrorCode(error) === '23505'

/** Na záznam míří jiný záznam (cizí klíč s `restrict`). */
export const isReferencedViolation = (error: unknown) =>
    ['23001', '23503'].includes(getPgErrorCode(error) ?? '')
