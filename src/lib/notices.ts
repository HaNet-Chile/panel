import { call } from '@/lib/callable'

// Notificaciones de Organizar (hanetcl functions/notices.js): Admin, CEE y HNT
// mandan un mensaje corto que suena como push y queda en Notificaciones.
// Sale a nombre del Espacio, nunca de una persona. Límite diario: CEE 5, Admin 30.

export type NoticeAudience =
  | { kind: 'all'; staff?: boolean }
  | { kind: 'jornada'; jornada: 'manana' | 'tarde'; staff?: boolean }
  | { kind: 'courses'; courseIds: string[] }
  | { kind: 'leads' }
  | { kind: 'directivas' }
  | { kind: 'group'; groupId: string }
  | { kind: 'students'; uids: string[] }

export type NoticeLink = 'calendar' | { eventId: string } | null

export type Notice = {
  id: string
  from: string
  label: string
  body: string
  reached: number
  at: number
  url: string | null
  senderName: string | null
  senderRole: string | null
}

export type NoticeGroup = { id: string; name: string; members: { uid: string; name: string; courseId: string | null }[]; updatedAt: number }

export const NOTICE_MAX = 200
export const NOTICE_DAILY: Record<string, number> = { CEE: 5, Admin: 30 }

export async function sendNotice(audience: NoticeAudience, body: string, link: NoticeLink, dryRun: boolean) {
  return call<{ audience: NoticeAudience; body: string; link: NoticeLink; dryRun: boolean }, { reached: number; id?: string }>('sendNotice')({ audience, body, link, dryRun })
}

export async function listNotices() {
  return call<Record<string, never>, { notices: Notice[]; from: string }>('listNotices')({})
}

export async function listNoticeGroups() {
  return (await call<Record<string, never>, { groups: NoticeGroup[] }>('listNoticeGroups')({})).groups
}

export async function saveNoticeGroup(input: { id?: string; name: string; uids: string[] }) {
  return (await call<typeof input, { id: string }>('saveNoticeGroup')(input)).id
}

export async function deleteNoticeGroup(id: string) {
  await call<{ id: string }, { ok: boolean }>('deleteNoticeGroup')({ id })
}
