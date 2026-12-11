// Odesílání (transport, pojistky, ukládání .eml)
export {
    sendEmail,
    type EmailAttachment,
    type SendEmailOptions,
    type SendEmailResult,
} from './lib/send'

// Šablony (Layout + admin + web)
export * from './templates'
