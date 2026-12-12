import 'server-only'

import { and, db, eq, gt, invitations } from '@repo/db'

import { hashToken } from './token'

export const getInvitationById = async (id: string) =>
    (await db.query.invitations.findFirst({ where: eq(invitations.id, id) })) ?? null

/** Platná (nevypršelá) pozvánka podle tokenu z odkazu, jinak `null`. */
export const getValidInvitationByToken = async (token: string) =>
    (await db.query.invitations.findFirst({
        where: and(
            eq(invitations.tokenHash, hashToken(token)),
            gt(invitations.expiresAt, new Date()),
        ),
    })) ?? null

/** Má e-mail čekající (nevypršelou) pozvánku? */
export const hasActiveInvitation = async (email: string) =>
    Boolean(
        await db.query.invitations.findFirst({
            columns: { id: true },
            where: and(
                eq(invitations.email, email.toLowerCase()),
                gt(invitations.expiresAt, new Date()),
            ),
        }),
    )
