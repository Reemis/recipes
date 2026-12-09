export const EMAIL_TRANSPORT = process.env.EMAIL_TRANSPORT === 'smtp' ? 'smtp' : 'log'
export const EMAIL_SENDING_ENABLED = process.env.EMAIL_SENDING_ENABLED === 'true'
export const EMAIL_FROM = process.env.EMAIL_FROM ?? 'Recepty <noreply@recipes.local>'
export const EMAIL_SMTP_HOST = process.env.EMAIL_SMTP_HOST ?? 'localhost'
export const EMAIL_SMTP_PORT = Number(process.env.EMAIL_SMTP_PORT ?? '587')
export const EMAIL_SMTP_USER = process.env.EMAIL_SMTP_USER ?? ''
export const EMAIL_SMTP_PASS = process.env.EMAIL_SMTP_PASS ?? ''
