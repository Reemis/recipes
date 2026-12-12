import { createHash, randomBytes } from 'node:crypto'

/** Token do odkazu v e-mailu. Do DB jde jen jeho hash (`hashToken`). */
export const generateToken = () => randomBytes(32).toString('hex')

export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex')
