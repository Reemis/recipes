import { sql } from 'drizzle-orm'
import {
    bigint,
    boolean,
    check,
    index,
    integer,
    jsonb,
    pgTable,
    text,
    timestamp,
    uuid,
    type AnyPgColumn,
} from 'drizzle-orm/pg-core'

import type { CropArea } from '@repo/files'

import { createdAt, deletedAt, updatedAt, uuidPrimaryKey } from './common'
import { files } from './files'

export const USER_ROLES = ['SUPERADMIN', 'ADMIN'] as const

export type UserRole = (typeof USER_ROLES)[number]

export const isUserRole = (value: string): value is UserRole =>
    USER_ROLES.some(role => role === value)

/** SQL výraz pro CHECK sloupce s rolí, ať DB nepřijme jinou hodnotu než `USER_ROLES`. */
export const userRoleCheck = (column: string) =>
    sql.raw(`${column} in (${USER_ROLES.map(role => `'${role}'`).join(', ')})`)

export const users = pgTable(
    'users',
    {
        id: uuidPrimaryKey(),
        name: text('name').notNull(),
        email: text('email').notNull().unique(),
        emailVerified: boolean('email_verified').notNull().default(false),
        /**
         * Rozpracovaná změna e-mailu: nová adresa čeká na potvrzení ze současné a ověření z nové.
         * Platí jen odkaz pro tuto adresu vydaný po `emailChangeRequestedAt`, zrušení (i změnou
         * hesla) staré odkazy zneplatní.
         */
        pendingEmail: text('pending_email'),
        emailChangeRequestedAt: timestamp('email_change_requested_at', { withTimezone: true }),
        /** Adresa varianty avataru (výřez a zmenšení), čte ji session i `UserAvatar`. */
        image: text('image'),
        avatarFileId: uuid('avatar_file_id').references((): AnyPgColumn => files.id, {
            onDelete: 'restrict',
        }),
        /** Výřez avataru z originálu, `image` se z něj skládá. */
        avatarCrop: jsonb('avatar_crop').$type<CropArea>(),
        role: text('role').$type<UserRole>().notNull().default('ADMIN'),
        lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
        deletedAt: deletedAt(),
        createdAt: createdAt(),
        updatedAt: updatedAt(),
    },
    () => [check('users_role_check', userRoleCheck('role'))],
)

export const sessions = pgTable(
    'sessions',
    {
        id: uuidPrimaryKey(),
        userId: uuid('user_id')
            .notNull()
            .references(() => users.id, { onDelete: 'cascade' }),
        token: text('token').notNull().unique(),
        expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
        ipAddress: text('ip_address'),
        userAgent: text('user_agent'),
        createdAt: createdAt(),
        updatedAt: updatedAt(),
    },
    table => [index('sessions_user_id_idx').on(table.userId)],
)

export const accounts = pgTable(
    'accounts',
    {
        id: uuidPrimaryKey(),
        userId: uuid('user_id')
            .notNull()
            .references(() => users.id, { onDelete: 'cascade' }),
        accountId: text('account_id').notNull(),
        providerId: text('provider_id').notNull(),
        accessToken: text('access_token'),
        refreshToken: text('refresh_token'),
        accessTokenExpiresAt: timestamp('access_token_expires_at', { withTimezone: true }),
        refreshTokenExpiresAt: timestamp('refresh_token_expires_at', { withTimezone: true }),
        scope: text('scope'),
        idToken: text('id_token'),
        password: text('password'),
        createdAt: createdAt(),
        updatedAt: updatedAt(),
    },
    table => [index('accounts_user_id_idx').on(table.userId)],
)

export const verifications = pgTable(
    'verifications',
    {
        id: uuidPrimaryKey(),
        identifier: text('identifier').notNull(),
        value: text('value').notNull(),
        expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
        createdAt: createdAt(),
        updatedAt: updatedAt(),
    },
    table => [index('verifications_identifier_idx').on(table.identifier)],
)

export const rateLimits = pgTable('rate_limits', {
    id: uuidPrimaryKey(),
    key: text('key').notNull().unique(),
    count: integer('count').notNull(),
    lastRequest: bigint('last_request', { mode: 'number' }).notNull(),
})
