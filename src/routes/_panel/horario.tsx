import { createFileRoute, redirect } from '@tanstack/react-router'
import { CalendarOff } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Alert } from '@/components/arc/alert/alert'
import { Button } from '@/components/arc/button/button'
import { EmptyState } from '@/components/arc/empty-state/empty-state'
import { Select } from '@/components/arc/select/select'
import { Skeleton } from '@/components/arc/skeleton/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/arc/tabs/tabs'
import { PageHeader } from '@/components/common/page-header'
import { BlocksEditor, blockProblem } from '@/components/schedule/blocks-editor'
import { DayChangesPanel } from '@/components/schedule/day-changes-panel'
import { useAuth } from '@/lib/auth'
import { describeError } from '@/lib/errors'
import { getCourseSchedule, saveCourseSchedule, type CourseSchedule, type ScheduleBlock } from '@/lib/schedule'

export const Route = createFileRoute('/_panel/horario')({
  beforeLoad: ({ context }) => {
    if (!['Directiva', 'Admin', 'HNT'].includes(context.auth.role ?? '')) throw redirect({ to: '/' })
  },
  component: SchedulePage,
})

const MAX_BLOCKS = 80

const clean = ({ id, day, start, end, subject, room, kind }: ScheduleBlock): ScheduleBlock => ({ id, day, start, end, subject, room: room ?? '', ...(kind === 'break' ? { kind } : {}) })


/**
 * El horario del curso (lo que antes solo se editaba en la app) y, para la
 * administración, los días que cambian: suspensiones y salidas anticipadas.
 */
function SchedulePage() {
  const { role } = useAuth()
  const admin = role === 'Admin' || role === 'HNT'
  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Horario y días" description={admin ? 'El horario de cada curso y los días sin clases o con salida anticipada.' : 'El horario de tu curso.'} />
      {admin ? (
        <Tabs defaultValue="horario">
          <TabsList aria-label="Secciones">
            <TabsTrigger value="horario">Horario del curso</TabsTrigger>
            <TabsTrigger value="dias">Días que cambian</TabsTrigger>
          </TabsList>
          <TabsContent value="horario"><CourseScheduleEditor /></TabsContent>
          <TabsContent value="dias"><DayChangesPanel /></TabsContent>
        </Tabs>
      ) : <CourseScheduleEditor />}
    </div>
  )
}

function CourseScheduleEditor() {
  const [courseId, setCourseId] = useState<string | undefined>(undefined)
  const [schedule, setSchedule] = useState<CourseSchedule | null>(null)
  const [courses, setCourses] = useState<string[]>([])
  const [blocks, setBlocks] = useState<ScheduleBlock[]>([])
  const [loadError, setLoadError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  useEffect(() => {
    let active = true
    setSchedule(null)
    setLoadError(null)
    getCourseSchedule(courseId)
      .then(result => {
        if (!active) return
        setSchedule(result)
        setBlocks(result.blocks.map(clean))
        if (result.courses.length) setCourses(result.courses.filter(course => course !== 'Docente'))
      })
      .catch(failure => { if (active) setLoadError(describeError(failure, 'No pudimos cargar el horario.')) })
    return () => { active = false }
  }, [courseId])

  const changed = schedule ? JSON.stringify(blocks) !== JSON.stringify(schedule.blocks.map(clean)) : false
  const problems = blocks.some(block => blockProblem(block, true))
  const current = schedule?.courseId ?? null

  async function save() {
    if (!current) return
    setBusy(true)
    setError(null)
    setDone(false)
    try {
      const saved = await saveCourseSchedule(current, blocks)
      setSchedule(value => (value ? { ...value, blocks: saved.blocks } : value))
      setBlocks(saved.blocks.map(clean))
      setDone(true)
    } catch (failure) {
      setError(describeError(failure, 'No pudimos guardar el horario.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {courses.length > 0 && (
        <div className="w-full max-w-xs">
          <Select label="Curso" placeholder="Elige el curso" value={current ?? ''} onValueChange={setCourseId} options={courses.map(course => ({ value: course, label: course }))} />
        </div>
      )}
      {loadError && <Alert tone="danger" title="No pudimos cargar el horario">{loadError}</Alert>}
      {!schedule && !loadError && <Skeleton label="Cargando horario" lines={6} />}
      {schedule && !current && <EmptyState icon={<CalendarOff />} title="Elige un curso" description="Tu cuenta no tiene curso: elige cuál editar." />}
      {schedule && current && (
        <section className="flex flex-col gap-5 rounded-(--radius-surface) bg-(--surface) p-5 shadow-(--shadow-raised) sm:p-6">
          <p className="max-w-2xl text-(--text-secondary)">
            Los bloques del plan común de {current}, con sus recreos. Cada bloque abre el Hall de esa asignatura en la app. Los electivos y dominios se editan en su Hall.
            {schedule.updatedAt ? ` Última vez: ${new Date(schedule.updatedAt).toLocaleDateString('es-CL', { day: 'numeric', month: 'long' })}.` : ''}
          </p>
          <BlocksEditor blocks={blocks} onChange={next => { setBlocks(next); setDone(false) }} withSubject max={MAX_BLOCKS} disabled={!schedule.canEdit || busy} />
          {!schedule.canEdit && <p className="text-(--text-secondary)">Tu rol no edita este horario.</p>}
          <Alert tone="danger" title="No se guardó" open={!!error}>{error}</Alert>
          <Alert tone="success" title="Listo. El horario ya cambió en la app." open={done && !changed} />
          {schedule.canEdit && (
            <div className="flex flex-wrap gap-2">
              <Button loading={busy} disabled={!changed || problems} onClick={() => void save()}>Guardar horario</Button>
              {changed && <Button variant="ghost" disabled={busy} onClick={() => setBlocks(schedule.blocks.map(clean))}>Deshacer cambios</Button>}
            </div>
          )}
        </section>
      )}
    </div>
  )
}
