/**
 * Konfigurace e-mailů z proměnných prostředí:
 *
 * - `EMAIL_FROM`: odesílatel, povinný (bez výchozí hodnoty, ať e-maily nechodí z cizí adresy)
 * - `EMAIL_SMTP_HOST`, `EMAIL_SMTP_PORT`, `EMAIL_SMTP_USER`, `EMAIL_SMTP_PASS`: SMTP server
 * - `EMAIL_TRANSPORT`: `log` | `smtp` | `sendmail` (výchozí `log`)
 * - `EMAIL_SENDING_ENABLED`: `true` | `false` (výchozí `false`)
 * - `APP_ENVIRONMENT`: mimo produkci prefix prostředí v předmětu
 *
 * Proměnné musí být i v `globalEnv` v `turbo.json`, jinak je Turborepo za běhu skryje.
 */
export type EmailTransport = 'log' | 'smtp' | 'sendmail'

const parseTransport = (value: string | undefined): EmailTransport =>
    value === 'smtp' || value === 'sendmail' ? value : 'log'

export const SMTP_HOST = process.env.EMAIL_SMTP_HOST || 'localhost'
export const SMTP_PORT = Number(process.env.EMAIL_SMTP_PORT) || 587
export const SMTP_USER = process.env.EMAIL_SMTP_USER || ''
export const SMTP_PASS = process.env.EMAIL_SMTP_PASS || ''
export const SMTP_FROM = process.env.EMAIL_FROM || ''
export const EMAIL_TRANSPORT = parseTransport(process.env.EMAIL_TRANSPORT)
export const EMAIL_SENDING_ENABLED = process.env.EMAIL_SENDING_ENABLED === 'true'
export const APP_ENVIRONMENT = process.env.APP_ENVIRONMENT || process.env.NODE_ENV || 'development'
