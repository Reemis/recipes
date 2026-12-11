/** Kořen admina, obrázky e-mailu leží v `apps/admin/public/email/`. S webem se přesunou tam. */
const ASSETS_URL = process.env.NEXT_PUBLIC_ADMIN_URL ?? 'http://localhost:3001'

/** Soubory v `apps/admin/public/email/`. Nový obrázek přidat sem, jinak ho `asset` nepřijme. */
type EmailAsset = 'logo.png'

/**
 * Absolutní adresa souboru z `apps/admin/public/email/`. E-mail se čte mimo aplikaci, relativní
 * cesta by v poštovním klientu nevedla nikam.
 */
export const asset = (path: EmailAsset) => `${ASSETS_URL.replace(/\/$/, '')}/email/${path}`
