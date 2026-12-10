import { Coffee, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/arc/button/button'
import { newBlockId, WEEKDAYS, type ScheduleBlock } from '@/lib/schedule'
import { SUBJECTS } from '@/lib/subjects'

const field = 'h-10 rounded-full border-0 bg-(--field) px-3 text-(--foreground)'

function minutes(time: string) {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

/** Un bloque está bien si termina después de empezar y tiene asignatura. */
export function blockProblem(block: ScheduleBlock, withSubject: boolean) {
  if (!/^\d{2}:\d{2}$/.test(block.start) || !/^\d{2}:\d{2}$/.test(block.end) || minutes(block.end) <= minutes(block.start)) return 'Termina antes de empezar.'
  if (withSubject && !block.subject.trim()) return 'Falta la asignatura.'
  return null
}

/**
 * Los bloques de un horario, por día, como filas editables. En el horario del
 * curso cada bloque lleva asignatura (o es recreo); en un Hall la asignatura
 * es la del Hall, así que no se pide.
 */
export function BlocksEditor({ blocks, onChange, withSubject, max, disabled }: {
  blocks: ScheduleBlock[]
  onChange: (blocks: ScheduleBlock[]) => void
  withSubject: boolean
  max: number
  disabled?: boolean
}) {
  const sorted = [...blocks].sort((a, b) => a.day - b.day || a.start.localeCompare(b.start))
  const days = [...new Set([1, 2, 3, 4, 5, ...sorted.map(block => block.day)])].sort()
  const edit = (id: string, change: Partial<ScheduleBlock>) => onChange(blocks.map(block => (block.id === id ? { ...block, ...change } : block)))
  const remove = (id: string) => onChange(blocks.filter(block => block.id !== id))
  const add = (day: number, kind?: 'break') => {
    const last = sorted.filter(block => block.day === day).at(-1)
    const start = last?.end ?? '08:00'
    const end = `${String(Math.min(23, Math.floor((minutes(start) + (kind ? 15 : 45)) / 60))).padStart(2, '0')}:${String((minutes(start) + (kind ? 15 : 45)) % 60).padStart(2, '0')}`
    onChange([...blocks, { id: newBlockId(), day, start, end, subject: kind ? 'Recreo' : '', room: '', ...(kind ? { kind } : {}) }])
  }

  return (
    <div className="flex flex-col gap-5">
      <datalist id="schedule-subjects">{SUBJECTS.map(subject => <option key={subject.id} value={subject.name} />)}</datalist>
      {days.map(day => {
        const list = sorted.filter(block => block.day === day)
        return (
          <section key={day} className="flex flex-col gap-2">
            <h3 className="px-1 font-semibold">{WEEKDAYS[day]}</h3>
            {list.length === 0 && <p className="px-1 text-(length:--text-sm) text-(--text-muted)">Sin bloques.</p>}
            <ul className="flex flex-col gap-2">
              {list.map(block => {
                const problem = blockProblem(block, withSubject)
                const isBreak = block.kind === 'break'
                return (
                  <li key={block.id} className="flex flex-wrap items-center gap-2 rounded-(--radius-panel) bg-(--surface-muted) p-2">
                    <input aria-label="Empieza" type="time" className={`${field} w-28`} value={block.start} disabled={disabled} onChange={event => edit(block.id, { start: event.target.value })} />
                    <span aria-hidden="true" className="text-(--text-muted)">a</span>
                    <input aria-label="Termina" type="time" className={`${field} w-28`} value={block.end} disabled={disabled} onChange={event => edit(block.id, { end: event.target.value })} />
                    {withSubject && (isBreak
                      ? <span className="flex h-10 min-w-40 flex-1 items-center gap-2 px-3 text-(--text-secondary)"><Coffee aria-hidden="true" className="size-4" />Recreo</span>
                      : <input aria-label="Asignatura" list="schedule-subjects" placeholder="Asignatura" maxLength={40} className={`${field} min-w-40 flex-1`} value={block.subject} disabled={disabled} onChange={event => edit(block.id, { subject: event.target.value })} />)}
                    {!isBreak && <input aria-label="Sala" placeholder="Sala" maxLength={20} className={`${field} w-24`} value={block.room} disabled={disabled} onChange={event => edit(block.id, { room: event.target.value })} />}
                    <Button size="sm" variant="ghost" aria-label="Quitar bloque" disabled={disabled} onClick={() => remove(block.id)}><Trash2 aria-hidden="true" className="size-4" /></Button>
                    {problem && <span className="w-full px-2 text-(length:--text-sm) text-(--accent)">{problem}</span>}
                  </li>
                )
              })}
            </ul>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" disabled={disabled || blocks.length >= max} onClick={() => add(day)}><Plus aria-hidden="true" className="size-4" />Bloque</Button>
              {withSubject && <Button size="sm" variant="ghost" disabled={disabled || blocks.length >= max} onClick={() => add(day, 'break')}><Coffee aria-hidden="true" className="size-4" />Recreo</Button>}
              {day === 5 && !days.includes(6) && <Button size="sm" variant="ghost" disabled={disabled || blocks.length >= max} onClick={() => add(6)}>Agregar sábado</Button>}
            </div>
          </section>
        )
      })}
    </div>
  )
}
