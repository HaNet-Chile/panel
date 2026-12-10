import { useMemo, useState } from 'react'
import { Alert } from '@/components/arc/alert/alert'
import { Button } from '@/components/arc/button/button'
import { Skeleton } from '@/components/arc/skeleton/skeleton'
import { Switch } from '@/components/common/switch'
import { describeError } from '@/lib/errors'
import { listMembers, plural, type AdminInstitution } from '@/lib/hnt-admin'
import { promoteCourses, type CourseMove, type PromoteResult } from '@/lib/people-admin'
import { useLoad } from '@/lib/use-load'

const STAFF_COURSE = 'Docente'
const ORDINALS = ['Primero', 'Segundo', 'Tercero', 'Cuarto', 'Quinto', 'Sexto', 'Séptimo', 'Octavo']

/**
 * El curso que sigue, si el nombre es de los de siempre ("Primero Medio A" →
 * "Segundo Medio A", "Octavo Básico B" → "Primero Medio B"). Cuarto Medio
 * egresa. Lo demás queda para escribirlo a mano.
 */
export function nextCourse(course: string): { to: string | null; leaves: boolean } {
  const match = course.match(/^(\S+)\s+(Medio|Básico|Basico)\b(.*)$/i)
  if (!match) return { to: null, leaves: false }
  const [, ordinal, level, rest] = match
  const index = ORDINALS.findIndex(item => item.toLowerCase() === ordinal.toLowerCase())
  if (index < 0) return { to: null, leaves: false }
  const medio = level.toLowerCase() === 'medio'
  if (medio && index === 3) return { to: null, leaves: true }
  if (!medio && index === 7) return { to: `Primero Medio${rest}`, leaves: false }
  if (medio && index > 3) return { to: null, leaves: false }
  return { to: `${ORDINALS[index + 1]} ${medio ? 'Medio' : 'Básico'}${rest}`, leaves: false }
}

type Row = { course: string; count: number; to: string; leaves: boolean }

/**
 * "Pasar de año" (adminPromoteCourses): todos los cursos de una vez, para
 * marzo. Cada estudiante (y su perfil, si ya se vinculó) queda en el curso
 * nuevo; los que egresan salen de la nómina y se desvinculan. Primero cuenta
 * y pide confirmar.
 */
export function PromotePanel({ institution }: { institution: Pick<AdminInstitution, 'id' | 'name'> }) {
  const { data, error, retry, refresh } = useLoad(() => listMembers(institution.id), [institution.id], 'No pudimos cargar los cursos.')
  const courses = useMemo(() => {
    const counts = new Map<string, number>()
    for (const member of data?.members ?? []) {
      if (member.curso && member.curso !== STAFF_COURSE) counts.set(member.curso, (counts.get(member.curso) ?? 0) + 1)
    }
    return [...counts.entries()].sort(([a], [b]) => a.localeCompare(b, 'es'))
  }, [data])
  const [rows, setRows] = useState<Row[] | null>(null)
  const [preview, setPreview] = useState<PromoteResult | null>(null)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)
  const [done, setDone] = useState<PromoteResult | null>(null)

  const shown: Row[] = rows ?? courses.map(([course, count]) => {
    const next = nextCourse(course)
    return { course, count, to: next.to ?? '', leaves: next.leaves }
  })
  const moves: CourseMove[] = shown
    .filter(row => row.leaves || (row.to.trim() && row.to.trim() !== row.course))
    .map(row => ({ from: row.course, to: row.leaves ? null : row.to.trim() }))

  const edit = (course: string, change: Partial<Row>) => {
    setPreview(null)
    setDone(null)
    setRows(shown.map(row => (row.course === course ? { ...row, ...change } : row)))
  }

  async function run(dryRun: boolean) {
    setBusy(true)
    setFailure(null)
    try {
      const result = await promoteCourses(institution.id, moves, dryRun)
      if (dryRun) setPreview(result)
      else {
        setDone(result)
        setPreview(null)
        setRows(null)
        refresh()
      }
    } catch (problem) {
      setFailure(describeError(problem, 'No pudimos pasar de año. Inténtalo nuevamente.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="flex flex-col gap-5 rounded-(--radius-surface) bg-(--surface) p-6 shadow-(--shadow-raised)">
      <div className="flex flex-col gap-1">
        <h2 className="text-(length:--text-lg) font-semibold">Pasar de año</h2>
        <p className="max-w-2xl text-(--text-secondary)">
          Mueve todos los cursos de una vez, por ejemplo en marzo. Cada estudiante queda en su curso nuevo, también en la app, con el Calendar y los Halls de plan común de ese curso. Los que egresan salen de la nómina y se desvinculan; su HaNet ID queda. Los docentes no se mueven.
        </p>
      </div>

      {error && <Alert tone="danger" title="No pudimos cargar los cursos">{error} <button type="button" className="font-medium underline underline-offset-2" onClick={retry}>Reintentar</button></Alert>}
      {!data && !error && <Skeleton label="Cargando cursos" lines={4} />}
      {data && courses.length === 0 && <p className="text-(--text-secondary)">La nómina todavía no tiene cursos.</p>}

      {data && courses.length > 0 && (
        <div className="overflow-x-auto rounded-(--radius-panel) border border-(--border-subtle)">
          <table className="w-full text-left">
            <thead className="border-b border-(--border) text-(length:--text-sm) text-(--text-secondary)">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Curso actual</th>
                <th scope="col" className="px-4 py-3 font-medium">Pasa a</th>
                <th scope="col" className="px-4 py-3 font-medium whitespace-nowrap">Egresa</th>
              </tr>
            </thead>
            <tbody>
              {shown.map(row => (
                <tr key={row.course} className="border-t border-(--border-subtle) first:border-t-0 align-middle">
                  <td className="min-w-44 px-4 py-2.5">
                    <span className="flex flex-col">
                      <span className="font-medium [overflow-wrap:anywhere]">{row.course}</span>
                      <span className="text-(length:--text-sm) text-(--text-muted) tabular-nums">{plural(row.count, 'persona', 'personas')}</span>
                    </span>
                  </td>
                  <td className="min-w-56 px-4 py-2.5">
                    {row.leaves
                      ? <span className="text-(--text-secondary)">Sale de la nómina</span>
                      : <input aria-label={`Curso nuevo de ${row.course}`} className="h-10 w-full rounded-full border-0 bg-(--field) px-4 text-(--foreground) placeholder:text-(--text-muted)" placeholder="Se queda igual" value={row.to} maxLength={60} onChange={event => edit(row.course, { to: event.target.value })} />}
                  </td>
                  <td className="px-4 py-2.5"><Switch label={`${row.course} egresa`} checked={row.leaves} onChange={leaves => edit(row.course, { leaves })} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {preview && (
        <Alert tone="warning" title="Revisa antes de confirmar">
          {[
            preview.moved ? `${plural(preview.moved, 'persona cambia', 'personas cambian')} de curso` : null,
            preview.left ? `${plural(preview.left, 'persona egresa', 'personas egresan')} y sale de la nómina` : null,
            preview.linked ? `${plural(preview.linked, 'ya tiene', 'ya tienen')} HaNet vinculado y lo ve al tiro` : null,
            preview.skipped ? `${plural(preview.skipped, 'cuenta', 'cuentas')} de Administración o del equipo HaNet no se mueve` : null,
          ].filter(Boolean).join('. ')}. No se puede deshacer de una vez: para volver atrás hay que mover los cursos al revés.
        </Alert>
      )}
      <Alert tone="danger" title="No se pasó de año" open={!!failure}>{failure}</Alert>
      <Alert tone="success" title="Listo. Los cursos ya cambiaron." open={!!done}>
        {done ? `${plural(done.moved, 'persona cambió', 'personas cambiaron')} de curso y ${plural(done.left, 'egresó', 'egresaron')}.` : ''}
      </Alert>

      {data && courses.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {preview
            ? <>
                <Button variant="danger" loading={busy} onClick={() => void run(false)}>Pasar de año ahora</Button>
                <Button variant="ghost" disabled={busy} onClick={() => setPreview(null)}>Cancelar</Button>
              </>
            : <Button loading={busy} disabled={moves.length === 0} onClick={() => void run(true)}>Revisar el cambio</Button>}
        </div>
      )}
    </section>
  )
}
