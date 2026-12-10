import { useEffect, useState, type FormEvent } from 'react'
import { Alert } from '@/components/arc/alert/alert'
import { Button } from '@/components/arc/button/button'
import { Dialog, DialogContent } from '@/components/arc/dialog/dialog'
import { Input } from '@/components/arc/input/input'
import { Select } from '@/components/arc/select/select'
import { createHall, HALL_THEMES, hallThemeImage, listHallCourses, PLAN_LABELS, updateHall, type Hall, type HallPlan } from '@/lib/classhall'
import { describeError } from '@/lib/errors'
import { SUBJECTS } from '@/lib/subjects'

const THEME_NAMES: Record<string, string> = {
  math: 'Matemáticas', geometry: 'Geometría', physics: 'Física', biology: 'Biología', english: 'Inglés',
  languageArts: 'Lenguaje', writing: 'Escritura', socialStudies: 'Historia', geography: 'Geografía', read: 'Lectura',
  backToSchool: 'Regreso a clases', hobby: 'Arte', gameNight: 'Juegos', sailing: 'Navegar',
}

const PLAN_NOTES: Record<HallPlan, string> = {
  comun: 'Todo el curso queda dentro, sin código.',
  electivo: 'Formación general electiva de 3° y 4°. Se entra con el código.',
  dominio: 'Plan diferenciado (profundización). Se entra con el código.',
}

/**
 * Crear un Hall (createHall) o cambiar su asignatura, tipo y fondo
 * (updateHall). El curso se elige al crearlo y después no cambia.
 */
export function HallDialog({ open, onOpenChange, hall, onSaved }: {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Sin Hall, crea uno nuevo. */
  hall?: Pick<Hall, 'id' | 'subject' | 'theme' | 'plan' | 'courseId'> | null
  onSaved: (result: { hallId: string; code?: string; subject: string; theme: string; plan: HallPlan }) => void
}) {
  const [subject, setSubject] = useState(hall?.subject ?? '')
  const [plan, setPlan] = useState<HallPlan>(hall?.plan ?? 'comun')
  const [theme, setTheme] = useState(hall?.theme ?? 'backToSchool')
  const [courseId, setCourseId] = useState(hall?.courseId ?? '')
  const [courses, setCourses] = useState<string[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open || hall || courses) return
    listHallCourses().then(setCourses).catch(failure => setError(describeError(failure, 'No pudimos cargar los cursos.')))
  }, [open, hall, courses])

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (subject.trim().length < 2) return setError('Escribe el nombre de la asignatura.')
    if (!hall && !courseId) return setError('Elige el curso de este Hall.')
    setBusy(true)
    setError(null)
    try {
      const input = { subject: subject.trim(), plan, theme }
      if (hall) onSaved(await updateHall(hall.id, input))
      else {
        const created = await createHall({ ...input, courseId })
        onSaved({ ...input, hallId: created.hallId, code: created.code })
      }
      onOpenChange(false)
    } catch (failure) {
      setError(describeError(failure, 'No pudimos guardar el Hall.'))
    } finally {
      setBusy(false)
    }
  }

  const suggestions = SUBJECTS.filter(item => item.plans.includes(plan))

  return (
    <Dialog open={open} onOpenChange={next => { if (!busy) { setError(null); onOpenChange(next) } }}>
      <DialogContent title={hall ? 'Editar Hall' : 'Nuevo Hall'} description={hall ? hall.courseId : 'Una asignatura en un curso.'}>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <Select label="Tipo" value={plan} onValueChange={value => setPlan(value as HallPlan)} description={PLAN_NOTES[plan]}
            options={(Object.keys(PLAN_LABELS) as HallPlan[]).map(value => ({ value, label: PLAN_LABELS[value] }))} />
          <Input label="Asignatura" value={subject} maxLength={60} list="hall-subjects" onChange={inputEvent => setSubject(inputEvent.target.value)}
            description="Elige una del catálogo para que coincida con el Calendar del curso." />
          <datalist id="hall-subjects">{suggestions.map(item => <option key={item.id} value={item.name} />)}</datalist>
          {!hall && (
            <Select label="Curso" placeholder={courses ? 'Elige el curso' : 'Cargando cursos'} value={courseId} onValueChange={setCourseId} disabled={!courses}
              description={plan === 'comun' ? undefined : 'El curso principal. Estudiantes de otros cursos entran con el código.'}
              options={(courses ?? []).filter(course => course !== 'Docente').map(course => ({ value: course, label: course }))} />
          )}
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-(length:--text-sm) font-medium">Fondo</legend>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {HALL_THEMES.map(item => (
                <button key={item} type="button" aria-pressed={theme === item} aria-label={THEME_NAMES[item] ?? item} onClick={() => setTheme(item)}
                  className="overflow-hidden rounded-[12px] outline-2 outline-offset-2 outline-transparent transition-[outline-color] duration-(--duration-fast) aria-pressed:outline-(--selected)">
                  <img src={hallThemeImage(item)} alt="" className="aspect-[2/1] w-full object-cover" />
                </button>
              ))}
            </div>
          </fieldset>
          <Alert tone="danger" title="No se guardó" open={!!error}>{error}</Alert>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" disabled={busy} onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" loading={busy}>{hall ? 'Guardar' : 'Crear Hall'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
