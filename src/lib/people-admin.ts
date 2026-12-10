import { call } from '@/lib/callable'

// Lo que antes solo se arreglaba en Firestore: corregir la nómina, mover
// cursos, los vínculos de familia, eliminar un HaNet ID y las frases del
// resumen del día. Funciones de hanetcl: members.js, family.js,
// account-delete.js y morning-test.js.

export type RosterEdit = { nombres: string; apellidos: string; curso: string; email: string }

/** Corrige una fila de la nómina. Si la persona ya se vinculó, su perfil (y su curso) cambian también. */
export async function updateRosterEntry(institutionId: string, rut: string, edit: RosterEdit) {
  return call<{ institutionId: string; rut: string } & RosterEdit, { rut: string; fullName: string; curso: string; email: string }>('adminUpdateRosterEntry')({ institutionId, rut, ...edit })
}

/** Saca a alguien de la nómina; si estaba vinculado, primero lo desvincula. */
export async function removeRosterEntry(institutionId: string, rut: string) {
  await call<{ institutionId: string; rut: string }, { removed: boolean }>('adminRemoveRosterEntry')({ institutionId, rut })
}

/** `to: null`: el curso egresa (sale de la nómina y se desvincula). */
export type CourseMove = { from: string; to: string | null }
export type PromoteResult = { dryRun: boolean; moved: number; left: number; linked: number; skipped: number }

export async function promoteCourses(institutionId: string, moves: CourseMove[], dryRun: boolean) {
  return call<{ institutionId: string; moves: CourseMove[]; dryRun: boolean }, PromoteResult>('adminPromoteCourses', { timeout: 540_000 })({ institutionId, moves, dryRun })
}

export type GuardianLink = {
  guardianUid: string
  guardianName: string
  guardianEmail: string | null
  relation: 'madre' | 'padre' | 'apoderado' | 'tutor'
  status: 'active' | 'pending'
  requestedAt: number | null
  since: number | null
  studentUid: string
  studentName: string
  studentCourse: string | null
}

export async function listGuardians(institutionId: string) {
  return (await call<{ institutionId: string }, { links: GuardianLink[] }>('adminListGuardians')({ institutionId })).links
}

export async function removeGuardian(institutionId: string, guardianUid: string, studentUid: string) {
  await call<{ institutionId: string; guardianUid: string; studentUid: string }, { ok: boolean }>('adminRemoveGuardian')({ institutionId, guardianUid, studentUid })
}

export type FoundAccount = {
  uid: string
  email: string | null
  name: string | null
  username: string | null
  role: string | null
  courseId: string | null
  institutionName: string | null
  blocked: boolean
  createdAt: number | null
  lastSignInAt: number | null
}

export async function findAccount(email: string) {
  return (await call<{ email: string }, { account: FoundAccount | null }>('adminFindAccount')({ email })).account
}

export async function deleteAccount(uid: string, confirmEmail: string) {
  await call<{ uid: string; confirmEmail: string }, { deleted: boolean }>('adminDeleteAccount', { timeout: 300_000 })({ uid, confirmEmail })
}

export type PhraseKind = 'prueba' | 'pruebaLluvia' | 'pruebas' | 'entrega' | 'lluvia' | 'frio' | 'calor' | 'lunes' | 'viernes' | 'normal'
export type PhraseSet = { kind: PhraseKind; phrases: string[]; defaults: string[] }

export const PHRASE_KINDS: Record<PhraseKind, { label: string; note: string }> = {
  prueba: { label: 'Día con prueba', note: 'Una prueba hoy.' },
  pruebaLluvia: { label: 'Prueba con lluvia', note: 'Una prueba y llueve.' },
  pruebas: { label: 'Varias pruebas', note: 'Dos o más pruebas hoy.' },
  entrega: { label: 'Día de entrega', note: 'Vence una tarea o entrega.' },
  lluvia: { label: 'Lluvia', note: 'Llueve y no hay pruebas.' },
  frio: { label: 'Frío', note: 'Máxima de 10° o menos.' },
  calor: { label: 'Calor', note: 'Máxima de 28° o más.' },
  lunes: { label: 'Lunes', note: 'Un lunes sin nada especial.' },
  viernes: { label: 'Viernes', note: 'Un viernes sin nada especial.' },
  normal: { label: 'Día normal', note: 'Cuando no calza ninguno de los otros.' },
}

export const PHRASE_HOLES = ['{dia}', '{materia}', '{hora}', '{pruebas}', '{n}', '{entrega}', '{primera}', '{entrada}', '{ciudad}', '{cielo}', '{min}', '{max}']

export async function getMorningPhrases() {
  return (await call<Record<string, never>, { kinds: PhraseSet[] }>('getMorningPhrases')({})).kinds
}

/** Una lista vacía vuelve a las frases escritas en el código. */
export async function setMorningPhrases(kind: PhraseKind, phrases: string[]) {
  return call<{ kind: PhraseKind; phrases: string[] }, PhraseSet>('setMorningPhrases')({ kind, phrases })
}

export type TestDevice = { platform: string; updatedAt: number | null; token: string; ok: boolean; error: string | null }

/** Una notificación de prueba a ti o a un HaNet ID (sin @). También queda en sus Notificaciones. */
export async function sendTestPush(input: { username?: string; title?: string; body?: string }) {
  return (await call<typeof input, { devices: TestDevice[] }>('adminSendTestPush')(input)).devices
}

/** El resumen del día de un tipo, con datos inventados, a tus propios dispositivos. */
export async function sendTestMorning(kind: PhraseKind | 'plain' | 'suspended') {
  return call<{ kind: string }, { sent: number; title: string; body: string }>('adminSendTestMorning')({ kind })
}
