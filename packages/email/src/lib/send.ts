import type { ReactElement } from 'react'

import nodemailer, { type SendMailOptions } from 'nodemailer'
import { render } from 'react-email'

import {
    APP_ENVIRONMENT,
    EMAIL_SENDING_ENABLED,
    EMAIL_TRANSPORT,
    SMTP_FROM,
    SMTP_HOST,
    SMTP_PASS,
    SMTP_PORT,
    SMTP_USER,
} from './config'
import { logEmail } from './log'

export type SendEmailResult = {
    sent: boolean
    logged: boolean
    reason?: 'transport_log' | 'sending_disabled'
}

export type EmailAttachment = {
    filename: string
    content: Buffer | string
    contentType?: string
}

export type SendEmailOptions = {
    /** Kopie. Duplicity a adresy, které už jsou v `to`, se vyřadí. */
    cc?: string[]
    attachments?: EmailAttachment[]
    /** Adresa pro odpověď (`Reply-To`), třeba e-mail návštěvníka z kontaktního formuláře. */
    replyTo?: string
}

const createTransporter = () => {
    if (EMAIL_TRANSPORT === 'smtp') {
        return nodemailer.createTransport({
            host: SMTP_HOST,
            port: SMTP_PORT,
            secure: SMTP_PORT === 465,
            auth: { user: SMTP_USER, pass: SMTP_PASS },
        })
    }

    if (EMAIL_TRANSPORT === 'sendmail') {
        return nodemailer.createTransport({
            sendmail: true,
            newline: 'unix',
            path: '/usr/sbin/sendmail',
        })
    }

    return null
}

const transporter = createTransporter()

/**
 * Kopie (cc): ořízne mezery, vyřadí prázdné a duplicity (bez ohledu na velikost písmen)
 * i adresy, které už jsou mezi hlavními příjemci v `to` (oddělení čárkou).
 */
const normalizeCc = (cc: string[], to: string) => {
    const seen = new Set(to.split(',').map(address => address.trim().toLowerCase()))
    const result: string[] = []

    for (const raw of cc) {
        const address = raw.trim()
        const lower = address.toLowerCase()

        if (!address || seen.has(lower)) {
            continue
        }

        seen.add(lower)
        result.push(address)
    }

    return result
}

/** Předmět jako název souboru: bez diakritiky, malými písmeny, ostatní znaky jako pomlčky. */
const normalizeForFilename = (text: string) =>
    text
        .toLowerCase()
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')

/**
 * Odeslání e-mailu. Vždy se uloží jako .eml, odejde až přes dvě pojistky:
 * 1. transport (`log` = nic se neodesílá),
 * 2. výslovné povolení (`EMAIL_SENDING_ENABLED=true`).
 *
 * @param to příjemci oddělení čárkou
 * @param element šablona React Email
 */
export const sendEmail = async (
    to: string,
    subject: string,
    element: ReactElement,
    options?: SendEmailOptions,
): Promise<SendEmailResult> => {
    const html = await render(element)
    const text = await render(element, { plainText: true })
    const cc = normalizeCc(options?.cc ?? [], to)
    const mailOptions: SendMailOptions = {
        from: SMTP_FROM,
        to,
        ...(cc.length > 0 ? { cc } : {}),
        ...(options?.attachments?.length ? { attachments: options.attachments } : {}),
        ...(options?.replyTo ? { replyTo: options.replyTo } : {}),
        subject,
        html,
        text,
    }

    await logEmail(mailOptions, normalizeForFilename(subject))

    console.info(`[email] Odesílání (${to}): ${subject}`, {
        transport: EMAIL_TRANSPORT,
        sendingEnabled: EMAIL_SENDING_ENABLED,
    })

    if (!transporter) {
        console.info(`[email] Jen uloženo do log/mails (transport=log): ${to}`)
        return { sent: false, logged: true, reason: 'transport_log' }
    }

    if (!EMAIL_SENDING_ENABLED) {
        console.info(`[email] Odesílání vypnuté (EMAIL_SENDING_ENABLED): ${to}`)
        return { sent: false, logged: true, reason: 'sending_disabled' }
    }

    const finalSubject =
        APP_ENVIRONMENT === 'production' ? subject : `[${APP_ENVIRONMENT.toUpperCase()}] ${subject}`

    try {
        await transporter.sendMail({ ...mailOptions, subject: finalSubject })

        console.info(`[email] Odesláno (${to}): ${finalSubject}`)

        return { sent: true, logged: true }
    } catch (error) {
        console.error(`[email] Odeslání selhalo (${to}): ${finalSubject}`, {
            transport: EMAIL_TRANSPORT,
            error,
        })
        throw error
    }
}
