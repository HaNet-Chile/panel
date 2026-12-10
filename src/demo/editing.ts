// Backend falso de lo que se edita desde el panel desde 2026-12-10: nómina,
// cursos, familias, cuentas, frases, Electividad, horario, días, avisos y Feed.
// Nombres inventados.
import type { ElectividadResult } from '@/lib/electividad'
import type { FeedPost, FeedSpace } from '@/lib/feed'
import type { Notice, NoticeGroup } from '@/lib/notices'
import type { GuardianLink, PhraseKind } from '@/lib/people-admin'
import type { DayChange, ScheduleBlock } from '@/lib/schedule'

type Data = Record<string, unknown>
const now = Date.now()
const day = 86_400_000

const guardians: GuardianLink[] = [
  { guardianUid: 'g1', guardianName: 'Carolina Fuentes Ibarra', guardianEmail: 'carolina.fuentes@correo.cl', relation: 'madre', status: 'active', requestedAt: now - 20 * day, since: now - 19 * day, studentUid: 'u2', studentName: 'Tomás Herrera Soto', studentCourse: 'Segundo Medio K' },
  { guardianUid: 'g2', guardianName: 'Jorge Muñoz Arriagada', guardianEmail: 'jorge.munoz@correo.cl', relation: 'padre', status: 'pending', requestedAt: now - 2 * day, since: null, studentUid: 'u3', studentName: 'Valentina Muñoz Lagos', studentCourse: 'Segundo Medio K' },
]

const phrases: Record<PhraseKind, string[]> = {
  prueba: ['Hoy rindes {materia} a las {hora}, ¡suerte!'], pruebaLluvia: ['Hacer prueba con sonidos de lluvia'], pruebas: ['Día de {n} pruebas, fuerzas'],
  entrega: ['Hoy se entrega {entrega}'], lluvia: ['¡LLUVIAAAAAA!!!'], frio: ['Abrígate, {min}° en {ciudad}'], calor: ['{max}° hoy, agua siempre'],
  lunes: ['Lunes otra vez'], viernes: ['¡Viernes!'], normal: ['Buen día'],
}
const custom: Partial<Record<PhraseKind, string[]>> = { viernes: ['¡VIERNES!', 'Último día, tú puedes'] }

const results: ElectividadResult[] = [
  { uid: 'u2', name: 'Tomás Herrera Soto', courseId: 'Segundo Medio K', answeredAt: now - 6 * day, top: [{ id: 'a', name: 'Ciencias y salud', percent: 82 }, { id: 'b', name: 'Tecnología', percent: 71 }, { id: 'c', name: 'Deportes', percent: 55 }], profile: null, consistency: 88, attempts: 2 },
  { uid: 'u3', name: 'Valentina Muñoz Lagos', courseId: 'Segundo Medio K', answeredAt: now - 3 * day, top: [{ id: 'd', name: 'Artes y diseño', percent: 90 }, { id: 'e', name: 'Comunicación', percent: 77 }, { id: 'f', name: 'Humanidades', percent: 60 }], profile: null, consistency: 74, attempts: 1 },
]

let blocks: ScheduleBlock[] = [
  { id: 'b1', day: 1, start: '08:00', end: '09:30', subject: 'Matemáticas', room: '12' },
  { id: 'b2', day: 1, start: '09:30', end: '09:45', subject: 'Recreo', room: '', kind: 'break' },
  { id: 'b3', day: 1, start: '09:45', end: '11:15', subject: 'Lenguaje y Literatura', room: '12' },
  { id: 'b4', day: 2, start: '08:00', end: '09:30', subject: 'Inglés', room: 'Lab' },
]

const changes: DayChange[] = [
  { id: 'c1', kind: 'early', from: new Date(now + 5 * day).toISOString().slice(0, 10), to: new Date(now + 5 * day).toISOString().slice(0, 10), endsAt: '13:00', scope: 'school', courses: [], reason: 'Consejo de profesores', byName: 'Rodrigo Álvarez', at: now - day, moved: 0, unmoved: 0 },
]

const notices: Notice[] = [
  { id: 'n1', from: 'Comunidad LCH Temuco', label: 'Todo el liceo', body: 'Mañana la entrada es a las 9:00 por el simulacro.', reached: 1102, at: now - 2 * day, url: null, senderName: 'Rodrigo Álvarez', senderRole: 'Admin' },
]
const groups: NoticeGroup[] = [
  { id: 'gr1', name: 'Selección de básquetbol', members: [{ uid: 'u2', name: 'Tomás Herrera Soto', courseId: 'Segundo Medio K' }], updatedAt: now - 9 * day },
]

const school: FeedSpace = { key: 'school', name: 'Comunidad LCH Temuco', initials: 'LCH', official: true, kind: 'Oficial', imageUrl: null }
const cee: FeedSpace = { key: 'cee', name: 'CEE LCH Temuco', initials: 'CEE', official: false, kind: 'Centro de estudiantes', imageUrl: null }
const posts: FeedPost[] = [
  { id: 'p1', space: school, body: 'Este viernes es la feria científica en el gimnasio. ¡Los esperamos!', images: [], tags: ['Actividades'], pinned: true, audience: { kind: 'all' }, createdAt: now - day, edited: false, reactions: [{ emoji: '🎉', count: 41, mine: false }], event: null, poll: null, canEdit: true, canPin: true },
  { id: 'p2', space: cee, body: 'Abrimos postulaciones para el taller de debate.', images: [], tags: ['Avisos'], pinned: false, audience: { kind: 'all' }, createdAt: now - 3 * day, edited: true, reactions: [], event: null, poll: null, canEdit: true, canPin: true },
]

export function editingCall(name: string, input: Data): unknown {
  switch (name) {
    case 'adminUpdateRosterEntry':
      return { rut: input.rut, fullName: `${input.nombres} ${input.apellidos}`, curso: input.curso, email: input.email }
    case 'adminRemoveRosterEntry':
      return { removed: true }
    case 'adminPromoteCourses':
      return { dryRun: input.dryRun === true, moved: 812, left: 214, linked: 655, skipped: 1 }
    case 'adminListGuardians':
      return { links: guardians }
    case 'adminRemoveGuardian':
      return { ok: true }
    case 'adminFindAccount':
      return { account: String(input.email).includes('nadie') ? null : { uid: 'u9', email: input.email, name: 'Ignacio Pérez Díaz', username: 'ignacio.p', role: 'Estudiante', courseId: 'Tercero Medio A', institutionName: 'LCH Temuco', blocked: false, createdAt: now - 80 * day, lastSignInAt: now - 4 * day } }
    case 'adminDeleteAccount':
      return { deleted: true }
    case 'getMorningPhrases':
      return { kinds: (Object.keys(phrases) as PhraseKind[]).map(kind => ({ kind, phrases: custom[kind] ?? [], defaults: phrases[kind] })) }
    case 'setMorningPhrases': {
      const kind = input.kind as PhraseKind
      custom[kind] = (input.phrases as string[]).length ? input.phrases as string[] : undefined
      return { kind, phrases: custom[kind] ?? [], defaults: phrases[kind] }
    }
    case 'adminSendTestPush':
      return { devices: [{ platform: 'ios', updatedAt: now - day, token: '…a8f3c1e', ok: true, error: null }] }
    case 'adminSendTestMorning':
      return { sent: 1, title: '¡VIERNES!', body: '☀️ 22° · Entras a las 8:00 con Lenguaje' }
    case 'listElectividadResults':
      return { results }
    case 'resetElectividad':
      return { reset: true }
    case 'getCourseSchedule':
      return { courseId: (input.courseId as string) || 'Segundo Medio K', blocks, updatedAt: now - 12 * day, canEdit: true, canChangeDays: true, courses: ['Primero Medio A', 'Segundo Medio K', 'Tercero Medio A', 'Cuarto Medio B'] }
    case 'saveCourseSchedule':
      blocks = input.blocks as ScheduleBlock[]
      return { courseId: input.courseId, blocks }
    case 'saveHallSchedule':
      return { blocks: input.blocks }
    case 'listDayChanges':
      return { changes, courses: ['Primero Medio A', 'Segundo Medio K', 'Tercero Medio A', 'Cuarto Medio B'] }
    case 'saveDayChange':
      return { moves: [{ title: 'Prueba de Química', subject: 'Química', from: now + 6 * day, to: now + 8 * day }], unmoved: [], reach: 1102, id: 'c2' }
    case 'deleteDayChange':
      return { restored: 0 }
    case 'sendNotice':
      return { reached: 1102, id: 'n2' }
    case 'listNotices':
      return { notices, from: 'Comunidad LCH Temuco' }
    case 'listNoticeGroups':
      return { groups }
    case 'saveNoticeGroup':
      return { id: (input.id as string) || 'gr2' }
    case 'deleteNoticeGroup':
      return { ok: true }
    case 'listFeed':
      return { posts, spaces: [school, cee], publishAs: [school, cee], tags: ['Avisos', 'Actividades', 'Becas', 'Deportes'], institutionName: 'LCH Temuco' }
    case 'saveFeedPost':
      return { id: (input.id as string) || 'p3' }
    case 'deleteFeedPost':
      return { ok: true }
    case 'setFeedPostPinned':
      return { pinned: input.pinned === true }
    case 'setFeedSpaceImage':
      return { imageUrl: null }
    case 'listHallCourses':
      return { courses: ['Primero Medio A', 'Segundo Medio K', 'Tercero Medio A', 'Cuarto Medio B'] }
    case 'createHall':
      return { hallId: 'h1', code: 'K7P2QX' }
    case 'updateHall':
      return { hallId: input.hallId, subject: input.subject, theme: input.theme, plan: input.plan }
    default:
      return undefined
  }
}
