import { useState } from 'react'
import { Alert } from '@/components/arc/alert/alert'
import { Button } from '@/components/arc/button/button'
import { Input } from '@/components/arc/input/input'
import SegmentedControl from '@/components/arc/segmented-control/segmented-control'
import { Skeleton } from '@/components/arc/skeleton/skeleton'
import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { Switch } from '@/components/common/switch'
import { ListGroup, ListRow } from '@/components/common/list'
import { describeError } from '@/lib/errors'
import { plural } from '@/lib/hnt-admin'
import { deleteDayChange, listDayChanges, saveDayChange, type DayChange, type DayChangeInput, type DayChangeKind, type DayChangePlan } from '@/lib/schedule'
import { useLoad } from '@/lib/use-load'

function dayText(day: string) {
  const [year, month, date] = day.split('-').map(Number)
  return new Date(year, month - 1, date, 12).toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long' })
}

function today() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago' }).format(new Date())
}

function changeTitle(change: Pick<DayChange, 'kind' | 'from' | 'to' | 'endsAt'>) {
  if (change.kind === 'early') return `Salida a las ${change.endsAt} · ${dayText(change.from)}`
  return change.from === change.to ? `Sin clases · ${dayText(change.from)}` : `Sin clases · ${dayText(change.from)} al ${dayText(change.to)}`
}

/**
 * Suspensiones y salidas anticipadas (listDayChanges, saveDayChange,
 * deleteDayChange), para la institución de quien entra. Las pruebas que caen
 * en lo perdido se mueven solas a la siguiente clase; antes de guardar se
 * muestra cuáles y a cuántas personas les llega el aviso.
 */
export function DayChangesPanel() {
  const { data, setData, error, retry, refresh } = useLoad(listDayChanges, [], 'No pudimos cargar los días que cambian.')
  const [kind, setKind] = useState<DayChangeKind>('suspended')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [endsAt, setEndsAt] = useState('13:00')
  const [scope, setScope] = useState<'school' | 'courses'>('school')
  const [courses, setCourses] = useState<string[]>([])
  const [reason, setReason] = useState('')
  const [notify, setNotify] = useState(true)
  const [plan, setPlan] = useState<DayChangePlan | null>(null)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)
  const [done, setDone] = useState<string | null>(null)
  const [removing, setRemoving] = useState<DayChange | null>(null)

  const input: DayChangeInput = {
    kind, from, ...(kind === 'suspended' ? { to: to || from } : { endsAt }), scope,
    courses: scope === 'courses' ? courses : [], reason: reason.trim(), notify,
  }
  const toError = kind === 'suspended' && to && from && to < from ? 'Tiene que ser después del primer día.' : undefined
  const ready = !!from && !toError && (scope === 'school' || courses.length > 0) && (kind === 'suspended' || /^\d{2}:\d{2}$/.test(endsAt))
  const reset = () => setPlan(null)

  async function check() {
    setBusy(true)
    setFailure(null)
    setDone(null)
    try {
      setPlan(await saveDayChange(input, true))
    } catch (problem) {
      setFailure(describeError(problem, 'No pudimos revisar el cambio.'))
    } finally {
      setBusy(false)
    }
  }

  async function save() {
    setBusy(true)
    setFailure(null)
    try {
      const result = await saveDayChange(input, false)
      setDone(`Listo. ${result.moves.length ? `${plural(result.moves.length, 'prueba se movió', 'pruebas se movieron')} a la siguiente clase. ` : ''}${notify ? `Le avisamos a ${plural(result.reach, 'persona', 'personas')}.` : ''}`)
      setPlan(null)
      setFrom('')
      setTo('')
      setReason('')
      refresh()
    } catch (problem) {
      setFailure(describeError(problem, 'No pudimos guardar el cambio.'))
    } finally {
      setBusy(false)
    }
  }

  if (error) return <Alert tone="danger" title="No pudimos cargar los días">{error} <button type="button" className="font-medium underline underline-offset-2" onClick={retry}>Reintentar</button></Alert>
  if (!data) return <Skeleton label="Cargando días" lines={4} />

  return (
    <div className="flex flex-col gap-6">
      {data.changes.length > 0 && (
        <ListGroup title="Próximos cambios">
          {data.changes.map(change => (
            <ListRow
              key={change.id}
              title={changeTitle(change)}
              description={[change.scope === 'school' ? 'Toda la institución' : change.courses.join(', '), change.reason, change.moved ? plural(change.moved, 'prueba movida', 'pruebas movidas') : null].filter(Boolean).join(' · ')}
              trailing={<Button size="sm" variant="ghost" onClick={() => setRemoving(change)}>Quitar</Button>}
            />
          ))}
        </ListGroup>
      )}

      <section className="flex flex-col gap-5 rounded-(--radius-surface) bg-(--surface) p-5 shadow-(--shadow-raised) sm:p-6">
        <div className="flex flex-col gap-1">
          <h2 className="text-(length:--text-lg) font-semibold">Nuevo cambio</h2>
          <p className="max-w-2xl text-(--text-secondary)">El Calendar, el Horario, los widgets y el resumen de la mañana lo muestran. Las pruebas que caen en lo perdido se mueven solas a la siguiente clase de esa asignatura y su docente recibe un aviso.</p>
        </div>
        <SegmentedControl label="Tipo de cambio" value={kind} onValueChange={value => { setKind(value as DayChangeKind); reset() }}
          options={[{ value: 'suspended', label: 'Sin clases' }, { value: 'early', label: 'Salida anticipada' }]} />
        <div className="grid max-w-3xl gap-4 sm:grid-cols-3">
          <Input label={kind === 'early' ? 'Día' : 'Desde'} type="date" min={today()} value={from} onChange={event => { setFrom(event.target.value); reset() }} />
          {kind === 'suspended'
            ? <Input label="Hasta (opcional)" type="date" min={from || today()} value={to} error={toError} onChange={event => { setTo(event.target.value); reset() }} />
            : <Input label="Hora de salida" type="time" value={endsAt} onChange={event => { setEndsAt(event.target.value); reset() }} />}
          <Input label="Motivo (opcional)" placeholder="Lluvias, jornada de reflexión…" value={reason} maxLength={120} onChange={event => { setReason(event.target.value); reset() }} />
        </div>
        <SegmentedControl label="Para quién" value={scope} onValueChange={value => { setScope(value as 'school' | 'courses'); reset() }}
          options={[{ value: 'school', label: 'Toda la institución' }, { value: 'courses', label: 'Algunos cursos' }]} />
        {scope === 'courses' && (
          <div className="flex flex-wrap gap-2">
            {data.courses.filter(course => course !== 'Docente').map(course => {
              const on = courses.includes(course)
              return (
                <button key={course} type="button" aria-pressed={on} onClick={() => { setCourses(list => (on ? list.filter(item => item !== course) : [...list, course])); reset() }}
                  className="h-9 rounded-full bg-(--surface-muted) px-4 text-(length:--text-sm) transition-colors duration-(--duration-fast) aria-pressed:bg-(--selected) aria-pressed:text-(--selected-foreground)">
                  {course}
                </button>
              )
            })}
          </div>
        )}
        <label className="flex items-center gap-3">
          <Switch label="Avisar con una notificación" checked={notify} onChange={value => { setNotify(value); reset() }} />
          <span>Avisar con una notificación</span>
        </label>

        {plan && (
          <Alert tone="warning" title="Revisa antes de guardar">
            {plan.moves.length
              ? `${plural(plan.moves.length, 'prueba se mueve', 'pruebas se mueven')}: ${plan.moves.slice(0, 5).map(move => `${move.title}${move.to ? ` (al ${new Date(move.to).toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric' })})` : ''}`).join(', ')}${plan.moves.length > 5 ? '…' : ''}. `
              : 'Ninguna prueba se mueve. '}
            {plan.unmoved.length ? `${plural(plan.unmoved.length, 'no encontró', 'no encontraron')} clase siguiente y queda igual. ` : ''}
            {notify ? `El aviso le llega a ${plural(plan.reach, 'persona', 'personas')}.` : 'Sin notificación.'}
          </Alert>
        )}
        <Alert tone="danger" title="No se guardó" open={!!failure}>{failure}</Alert>
        <Alert tone="success" title="Cambio guardado" open={!!done}>{done}</Alert>
        <div className="flex flex-wrap gap-2">
          {plan
            ? <>
                <Button loading={busy} onClick={() => void save()}>Guardar cambio</Button>
                <Button variant="ghost" disabled={busy} onClick={reset}>Volver</Button>
              </>
            : <Button loading={busy} disabled={!ready} onClick={() => void check()}>Revisar</Button>}
        </div>
      </section>

      <ConfirmDialog
        open={!!removing}
        onOpenChange={open => { if (!open) setRemoving(null) }}
        title="¿Quitar este cambio?"
        description={removing ? `${changeTitle(removing)}. Las pruebas que se movieron vuelven a su fecha si nadie las cambió, y avisamos que hay clases.` : ''}
        confirmLabel="Quitar cambio"
        failure="No pudimos quitar el cambio."
        onConfirm={async () => {
          if (!removing) return
          await deleteDayChange(removing.id, true)
          setData(value => (value ? { ...value, changes: value.changes.filter(item => item.id !== removing.id) } : value))
        }}
      />
    </div>
  )
}
