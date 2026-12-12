import { index, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core'

import { users, type UserRole } from './auth'
import { createdAt, uuidPrimaryKey } from './common'

/**
 * Pozvánky do administrace. Admin pozve e-mail s rolí, pozvaný si přes odkaz nastaví jméno
 * a heslo. Token je v DB jen jako SHA-256 hash, celý jde pouze v e-mailu.
 */
export const invitations = pgTable(
    'invitations',
    {
        id: uuidPrimaryKey(),
        email: text('email').notNull(),
        role: text('role').$type<UserRole>().notNull().default('ADMIN'),
        tokenHash: text('token_hash').notNull().unique(),
        expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
        createdById: uuid('created_by_id').references(() => users.id, { onDelete: 'set null' }),
        createdAt: createdAt(),
    },
    table => [index('invitations_email_idx').on(table.email)],
)
