import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

import nodemailer, { type SendMailOptions } from 'nodemailer'

/**
 * Uloží e-mail jako .eml do složky aplikace:
 * log/mails/2026/2026-12/2026-12-11/obnoveni-hesla.1797028628991.eml
 *
 * Jen pro kontrolu: když uložení selže (třeba kvůli oprávněním), odeslání nezastaví.
 */
export const logEmail = async (options: SendMailOptions, key: string) => {
    try {
        const eml = await nodemailer
            .createTransport({ streamTransport: true, buffer: true })
            .sendMail(options)
        const [year = '', month = '', day = ''] = new Date().toISOString().slice(0, 10).split('-')
        const outputDir = path.resolve(
            process.cwd(),
            'log/mails/',
            year,
            `${year}-${month}`,
            `${year}-${month}-${day}`,
        )

        await mkdir(outputDir, { recursive: true })
        await writeFile(path.join(outputDir, `${key}.${Date.now()}.eml`), eml.message.toString())
    } catch (error) {
        console.warn('[email] E-mail se nepodařilo uložit do souboru:', error)
    }
}
