import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import type { ReactElement } from 'react'

import nodemailer, { type SendMailOptions } from 'nodemailer'
import { render } from 'react-email'

import {
    EMAIL_FROM,
    EMAIL_SENDING_ENABLED,
    EMAIL_SMTP_HOST,
    EMAIL_SMTP_PASS,
    EMAIL_SMTP_PORT,
    EMAIL_SMTP_USER,
    EMAIL_TRANSPORT,
} from './config'

const smtpTransport =
    EMAIL_TRANSPORT === 'smtp'
        ? nodemailer.createTransport({
              host: EMAIL_SMTP_HOST,
              port: EMAIL_SMTP_PORT,
              secure: EMAIL_SMTP_PORT === 465,
              auth: { user: EMAIL_SMTP_USER, pass: EMAIL_SMTP_PASS },
          })
        : null

/** Uloží e-mail jako .eml do log/mails/<rok-měsíc-den>/ ve složce aplikace. Chyba neblokuje odeslání. */
const logEmail = async (options: SendMailOptions) => {
    try {
        const eml = await nodemailer
            .createTransport({ streamTransport: true, buffer: true })
            .sendMail(options)
        const day = new Date().toISOString().slice(0, 10)
        const directory = path.resolve(process.cwd(), 'log/mails', day)

        await mkdir(directory, { recursive: true })
        await writeFile(path.join(directory, `${Date.now()}.eml`), eml.message)
    } catch (error) {
        console.warn('[email] E-mail se nepodařilo uložit do souboru:', error)
    }
}

/**
 * Odeslání chrání dvě pojistky: EMAIL_TRANSPORT=smtp a EMAIL_SENDING_ENABLED=true.
 * Bez nich se e-mail jen uloží do log/mails.
 */
export const sendEmail = async (to: string, subject: string, element: ReactElement) => {
    const options: SendMailOptions = {
        from: EMAIL_FROM,
        to,
        subject,
        html: await render(element),
        text: await render(element, { plainText: true }),
    }

    await logEmail(options)

    if (!smtpTransport || !EMAIL_SENDING_ENABLED) {
        console.log(`[email] Neodesláno (${to}): ${subject}, uloženo v log/mails`)
        return
    }

    await smtpTransport.sendMail(options)
}
