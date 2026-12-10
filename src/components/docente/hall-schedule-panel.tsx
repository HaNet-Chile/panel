import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { Alert } from '@/components/arc/alert/alert'
import { Button } from '@/components/arc/button/button'
import { BlocksEditor, blockProblem } from '@/components/schedule/blocks-editor'
import type { Hall } from '@/lib/classhall'
import { describeError } from '@/lib/errors'
import { saveHallSchedule, WEEKDAYS, type ScheduleBlock } from '@/lib/schedule'

const MAX_HALL_BLOCKS = 12

function fromHall(hall: Hall): ScheduleBlock[] {
  return (hall.blocks ?? []).map(block => ({ id: block.id, day: block.day, start: block.start, end: block.end, subject: hall.subject, room: block.room ?? '' }))
}

/**
 * Las horas del Hall (saveHallSchedule). Un electivo o dominio guarda las
 * suyas y cada estudiante las ve sumadas a su semana; uno de plan común
 * toma las del horario del curso, que se edita en Horario y días.
 */
export function HallSchedulePanel({ hall, onSaved }: { hall: Hall; onSaved: () => void }) {
  const [blocks, setBlocks] = useState<ScheduleBlock[]>(() => fromHall(hall))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  if (hall.plan === 'comun') {
    const list = fromHall(hall)
    return (
      <section className="flex flex-col gap-3 rounded-(--radius-surface) bg-(--surface) p-5 shadow-(--shadow-raised)">
        <p className="text-(--text-secondary)">Un Hall de plan común usa las horas de {hall.subject} en el horario de {hall.courseId}. Lo edita su Directiva o la administración en <Link to="/horario" className="font-medium text-(--foreground) underline underline-offset-2">Horario y días</Link>.</p>
        {list.length > 0 && <ul className="flex flex-col gap-1">{list.map(block => <li key={block.id} className="tabular-nums">{WEEKDAYS[block.day]} · {block.start} a {block.end}{block.room ? ` · Sala ${block.room}` : ''}</li>)}</ul>}
      </section>
    )
  }

  const changed = JSON.stringify(blocks) !== JSON.stringify(fromHall(hall))
  const problems = blocks.some(block => blockProblem(block, false))

  async function save() {
    setBusy(true)
    setError(null)
    setDone(false)
    try {
      await saveHallSchedule(hall.id, blocks)
      setDone(true)
      onSaved()
    } catch (failure) {
      setError(describeError(failure, 'No pudimos guardar el horario.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="flex flex-col gap-5 rounded-(--radius-surface) bg-(--surface) p-5 shadow-(--shadow-raised) sm:p-6">
      <p className="max-w-2xl text-(--text-secondary)">Las horas de este {hall.plan === 'electivo' ? 'electivo' : 'dominio'}. Cada estudiante que entró con el código las ve en su semana, junto al horario de su curso.</p>
      <BlocksEditor blocks={blocks} onChange={next => { setBlocks(next); setDone(false) }} withSubject={false} max={MAX_HALL_BLOCKS} disabled={busy} />
      <Alert tone="danger" title="No se guardó" open={!!error}>{error}</Alert>
      <Alert tone="success" title="Listo. Las horas ya cambiaron en la app." open={done && !changed} />
      <Button className="self-start" loading={busy} disabled={!changed || problems} onClick={() => void save()}>Guardar horario</Button>
    </section>
  )
}
