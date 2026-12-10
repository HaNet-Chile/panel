import { call } from '@/lib/callable'

// Horario (hanetcl functions/schedule.js) y días que cambian (day-changes.js).
// El horario del curso lo editan su Directiva, Admin y HNT; los Halls
// electivos y de dominio guardan sus propios bloques. Suspensiones y salidas
// anticipadas: Admin y HNT, para su institución.

/** Día 1 = lunes … 6 = sábado. Horas "HH:MM". */
export type ScheduleBlock = { id: string; day: number; start: string; end: string; subject: string; room: string; kind?: 'break' }

export type CourseSchedule = {
  courseId: string | null
  blocks: ScheduleBlock[]
  updatedAt: number | null
  canEdit: boolean
  canChangeDays: boolean
  /** Para Admin y HNT, los cursos de la nómina. */
  courses: string[]
}

export const WEEKDAYS = ['', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']

export async function getCourseSchedule(courseId?: string) {
  return call<{ courseId?: string }, CourseSchedule>('getCourseSchedule')(courseId ? { courseId } : {})
}

export async function saveCourseSchedule(courseId: string, blocks: ScheduleBlock[]) {
  return call<{ courseId: string; blocks: ScheduleBlock[] }, { courseId: string; blocks: ScheduleBlock[] }>('saveCourseSchedule')({ courseId, blocks })
}

export async function saveHallSchedule(hallId: string, blocks: ScheduleBlock[]) {
  return (await call<{ hallId: string; blocks: ScheduleBlock[] }, { blocks: ScheduleBlock[] }>('saveHallSchedule')({ hallId, blocks })).blocks
}

export type DayChangeKind = 'suspended' | 'early'

export type DayChange = {
  id: string
  kind: DayChangeKind
  from: string
  to: string
  endsAt: string | null
  scope: 'school' | 'courses'
  courses: string[]
  reason: string
  byName: string
  at: number | null
  moved: number
  unmoved: number
}

export type DayChangeInput = {
  kind: DayChangeKind
  from: string
  to?: string
  endsAt?: string
  scope: 'school' | 'courses'
  courses: string[]
  reason: string
  notify: boolean
}

export type DayChangePlan = {
  moves: { title: string; subject: string; from: number; to: number | null }[]
  unmoved: { title: string; subject: string; at: number }[]
  reach: number
}

export async function listDayChanges() {
  return call<Record<string, never>, { changes: DayChange[]; courses: string[] }>('listDayChanges')({})
}

/** Con `dryRun`, solo dice qué pruebas se mueven y a cuántas personas les llega. */
export async function saveDayChange(input: DayChangeInput, dryRun: boolean) {
  return call<DayChangeInput & { dryRun: boolean }, DayChangePlan & { id?: string }>('saveDayChange', { timeout: 120_000 })({ ...input, dryRun })
}

export async function deleteDayChange(id: string, notify: boolean) {
  return call<{ id: string; notify: boolean }, { restored: number }>('deleteDayChange', { timeout: 120_000 })({ id, notify })
}

export function newBlockId() {
  return `b${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`
}
