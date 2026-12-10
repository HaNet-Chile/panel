import { call } from '@/lib/callable'

// HaNet Electividad (hanetcl functions/electividad.js): los resultados del test
// de intereses de la institución, para Admin y HNT. Borrar deja repetirlo desde cero.

export type ElectividadResult = {
  uid: string
  name: string
  courseId: string
  answeredAt: number | null
  top: { id: string; name: string; percent: number }[]
  profile: string | null
  /** Qué tan parejo respondió las preguntas repetidas, 0 a 100. */
  consistency: number
  attempts: number
}

export async function listElectividadResults(institutionId: string) {
  return (await call<{ institutionId: string }, { results: ElectividadResult[] }>('listElectividadResults')({ institutionId })).results
}

export async function resetElectividad(uid: string) {
  return (await call<{ uid: string }, { reset: boolean }>('resetElectividad')({ uid })).reset
}
