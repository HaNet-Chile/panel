import { createFileRoute, redirect } from '@tanstack/react-router'
import { Plus, Send } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Alert } from '@/components/arc/alert/alert'
import { Button } from '@/components/arc/button/button'
import { Dialog, DialogContent } from '@/components/arc/dialog/dialog'
import { Input } from '@/components/arc/input/input'
import { Select } from '@/components/arc/select/select'
import { Skeleton } from '@/components/arc/skeleton/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/arc/tabs/tabs'
import { Textarea } from '@/components/arc/textarea/textarea'
import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { ListGroup, ListRow } from '@/components/common/list'
import { PageHeader } from '@/components/common/page-header'
import { Switch } from '@/components/common/switch'
import { StudentPicker } from '@/components/notices/student-picker'
import { useAuth } from '@/lib/auth'
import { describeError } from '@/lib/errors'
import { listEvents } from '@/lib/events'
import { listMembers, plural, type Member } from '@/lib/hnt-admin'
import {
  deleteNoticeGroup, listNoticeGroups, listNotices, NOTICE_DAILY, NOTICE_MAX, saveNoticeGroup, sendNotice,
  type NoticeAudience, type NoticeGroup, type NoticeLink,
} from '@/lib/notices'
import { useLoad } from '@/lib/use-load'

export const Route = createFileRoute('/_panel/avisos')({
  beforeLoad: ({ context }) => {
    if (!['CEE', 'Admin', 'HNT'].includes(context.auth.role ?? '')) throw redirect({ to: '/' })
  },
  component: NoticesPage,
})

type Kind = NoticeAudience['kind']
const KIND_LABELS: Record<Kind, string> = {
  all: 'Toda la institución',
  jornada: 'Una jornada',
  courses: 'Algunos cursos',
  leads: 'Presidentes de curso',
  directivas: 'Directivas de curso',
  group: 'Un grupo guardado',
  students: 'Estudiantes elegidos',
}
const CEE_KINDS: Kind[] = ['all', 'jornada', 'courses', 'leads', 'directivas']

/**
 * Notificaciones de Organizar en el panel (sendNotice, listNotices y los
 * grupos): lo mismo que en la app, con más espacio para elegir.
 */
function NoticesPage() {
  const { role, panel } = useAuth()
  const full = role === 'Admin' || role === 'HNT'
  const institutionId = panel?.institution?.id ?? null
  const members = useLoad(() => (institutionId ? listMembers(institutionId).then(result => result.members) : Promise.resolve([] as Member[])), [institutionId], 'No pudimos cargar las personas.')
  const groups = useLoad(() => (full ? listNoticeGroups() : Promise.resolve([] as NoticeGroup[])), [full], 'No pudimos cargar los grupos.')

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Notificaciones" description={`Un mensaje corto que suena en los teléfonos y queda en Notificaciones. Sale a nombre de la institución${role === 'CEE' ? ' (el CEE)' : ''}, nunca de una persona.${NOTICE_DAILY[role ?? ''] ? ` Hasta ${NOTICE_DAILY[role ?? '']} al día.` : ''}`} />
      {!institutionId && <Alert tone="warning" title="Tu cuenta no está vinculada a una institución">Las notificaciones salen a las personas de tu institución.</Alert>}
      {institutionId && (
        <Tabs defaultValue="nueva">
          <TabsList aria-label="Secciones">
            <TabsTrigger value="nueva">Nueva</TabsTrigger>
            <TabsTrigger value="enviadas">Enviadas</TabsTrigger>
            {full && <TabsTrigger value="grupos">Grupos</TabsTrigger>}
          </TabsList>
          <TabsContent value="nueva"><Compose full={full} members={members.data} groups={groups.data ?? []} /></TabsContent>
          <TabsContent value="enviadas"><Sent /></TabsContent>
          {full && <TabsContent value="grupos"><Groups members={members.data} groups={groups.data} setGroups={groups.setData} /></TabsContent>}
        </Tabs>
      )}
    </div>
  )
}

function Compose({ full, members, groups }: { full: boolean; members: Member[] | null; groups: NoticeGroup[] }) {
  const [kind, setKind] = useState<Kind>('all')
  const [jornada, setJornada] = useState<'manana' | 'tarde'>('manana')
  const [staff, setStaff] = useState(false)
  const [courseIds, setCourseIds] = useState<string[]>([])
  const [groupId, setGroupId] = useState('')
  const [uids, setUids] = useState<string[]>([])
  const [body, setBody] = useState('')
  const [link, setLink] = useState('none')
  const [reach, setReach] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<string | null>(null)
  const events = useLoad(() => listEvents('institution').then(result => result.events.filter(event => event.startsAt > Date.now() - 86_400_000)), [], '')
  const courses = useMemo(() => [...new Set((members ?? []).map(member => member.curso))].filter(course => course && course !== 'Docente').sort((a, b) => a.localeCompare(b, 'es')), [members])

  const kinds = full ? (Object.keys(KIND_LABELS) as Kind[]) : CEE_KINDS
  const audience: NoticeAudience = kind === 'jornada' ? { kind, jornada, staff: full && staff }
    : kind === 'all' ? { kind, staff: full && staff }
      : kind === 'courses' ? { kind, courseIds }
        : kind === 'group' ? { kind, groupId }
          : kind === 'students' ? { kind, uids }
            : { kind }
  const noticeLink: NoticeLink = link === 'none' ? null : link === 'calendar' ? 'calendar' : { eventId: link }
  const ready = body.trim().length > 0 && body.length <= NOTICE_MAX
    && (kind !== 'courses' || courseIds.length > 0) && (kind !== 'group' || !!groupId) && (kind !== 'students' || uids.length > 0)
  const reset = () => setReach(null)

  async function check() {
    setBusy(true)
    setError(null)
    setDone(null)
    try {
      setReach((await sendNotice(audience, body.trim(), noticeLink, true)).reached)
    } catch (failure) {
      setError(describeError(failure, 'No pudimos contar a quiénes llega.'))
    } finally {
      setBusy(false)
    }
  }

  async function send() {
    setBusy(true)
    setError(null)
    try {
      const result = await sendNotice(audience, body.trim(), noticeLink, false)
      setDone(`Le llegó a ${plural(result.reached, 'persona', 'personas')}.`)
      setReach(null)
      setBody('')
    } catch (failure) {
      setError(describeError(failure, 'No pudimos enviar la notificación.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="flex flex-col gap-5 rounded-(--radius-surface) bg-(--surface) p-5 shadow-(--shadow-raised) sm:p-6">
      <div className="grid max-w-3xl gap-4 sm:grid-cols-2">
        <Select label="A quién le llega" value={kind} onValueChange={value => { setKind(value as Kind); reset() }} options={kinds.map(value => ({ value, label: KIND_LABELS[value] }))} />
        {kind === 'jornada' && (
          <Select label="Jornada" value={jornada} onValueChange={value => { setJornada(value as 'manana' | 'tarde'); reset() }}
            options={[{ value: 'manana', label: 'Mañana' }, { value: 'tarde', label: 'Tarde' }]} description="También le llega a quien no ha elegido jornada." />
        )}
        {kind === 'group' && (
          <Select label="Grupo" placeholder={groups.length ? 'Elige un grupo' : 'No hay grupos guardados'} value={groupId} disabled={!groups.length}
            onValueChange={value => { setGroupId(value); reset() }} options={groups.map(group => ({ value: group.id, label: `${group.name} (${group.members.length})` }))} />
        )}
      </div>
      {full && (kind === 'all' || kind === 'jornada') && (
        <label className="flex items-center gap-3">
          <Switch label="Sumar docentes y administración" checked={staff} onChange={value => { setStaff(value); reset() }} />
          <span>Sumar docentes y administración</span>
        </label>
      )}
      {kind === 'courses' && (
        <div className="flex flex-wrap gap-2">
          {!members && <Skeleton label="Cargando cursos" lines={1} />}
          {courses.map(course => {
            const on = courseIds.includes(course)
            return (
              <button key={course} type="button" aria-pressed={on} onClick={() => { setCourseIds(list => (on ? list.filter(item => item !== course) : [...list, course])); reset() }}
                className="h-9 rounded-full bg-(--surface-muted) px-4 text-(length:--text-sm) transition-colors duration-(--duration-fast) aria-pressed:bg-(--selected) aria-pressed:text-(--selected-foreground)">
                {course}
              </button>
            )
          })}
        </div>
      )}
      {kind === 'students' && (members ? <StudentPicker members={members} selected={uids} onChange={next => { setUids(next); reset() }} /> : <Skeleton label="Cargando estudiantes" lines={2} />)}
      <div className="max-w-3xl">
        <Textarea label="Mensaje" rows={3} value={body} maxLength={NOTICE_MAX} onChange={event => { setBody(event.target.value); reset() }}
          description={`${body.length} de ${NOTICE_MAX} caracteres`} />
      </div>
      <div className="w-full max-w-sm">
        <Select label="Al tocarla abre" value={link} onValueChange={value => { setLink(value); reset() }}
          options={[{ value: 'none', label: 'Solo Notificaciones' }, { value: 'calendar', label: 'El Calendar' }, ...(events.data ?? []).map(event => ({ value: event.id, label: `Evento: ${event.title}` }))]} />
      </div>
      <Alert tone="danger" title="No se envió" open={!!error}>{error}</Alert>
      <Alert tone="success" title="Notificación enviada" open={!!done}>{done}</Alert>
      <div className="flex flex-wrap gap-2">
        {reach !== null
          ? <>
              <Button loading={busy} disabled={reach === 0} onClick={() => void send()}><Send aria-hidden="true" className="size-4" />{reach === 0 ? 'No le llega a nadie' : `Enviar a ${plural(reach, 'persona', 'personas')}`}</Button>
              <Button variant="ghost" disabled={busy} onClick={reset}>Volver</Button>
            </>
          : <Button loading={busy} disabled={!ready} onClick={() => void check()}>Revisar</Button>}
      </div>
    </section>
  )
}

function Sent() {
  const { data, error, retry } = useLoad(listNotices, [], 'No pudimos cargar las enviadas.')
  if (error) return <Alert tone="danger" title="No pudimos cargar las enviadas">{error} <button type="button" className="font-medium underline underline-offset-2" onClick={retry}>Reintentar</button></Alert>
  if (!data) return <Skeleton label="Cargando enviadas" lines={4} />
  if (data.notices.length === 0) return <p className="text-(--text-secondary)">Todavía no se envía ninguna.</p>
  return (
    <ListGroup>
      {data.notices.map(notice => (
        <li key={notice.id} className="flex flex-col gap-1 px-4 py-3">
          <p className="[overflow-wrap:anywhere]">{notice.body}</p>
          <p className="text-(length:--text-sm) text-(--text-muted)">
            {[notice.from, notice.label, plural(notice.reached, 'persona', 'personas'), new Date(notice.at).toLocaleString('es-CL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }), notice.senderName ? `por ${notice.senderName}` : null].filter(Boolean).join(' · ')}
          </p>
        </li>
      ))}
    </ListGroup>
  )
}

function Groups({ members, groups, setGroups }: { members: Member[] | null; groups: NoticeGroup[] | null; setGroups: (update: (list: NoticeGroup[] | null) => NoticeGroup[] | null) => void }) {
  const [editing, setEditing] = useState<NoticeGroup | 'new' | null>(null)
  const [removing, setRemoving] = useState<NoticeGroup | null>(null)
  if (!groups) return <Skeleton label="Cargando grupos" lines={3} />
  return (
    <div className="flex flex-col gap-4">
      <p className="max-w-2xl text-(--text-secondary)">Grupos de estudiantes para avisarles juntos, como un equipo o un taller. Hasta 40 por institución.</p>
      <Button className="self-start" onClick={() => setEditing('new')}><Plus aria-hidden="true" className="size-4" />Nuevo grupo</Button>
      {groups.length > 0 && (
        <ListGroup>
          {groups.map(group => (
            <ListRow key={group.id} title={group.name} description={plural(group.members.length, 'estudiante', 'estudiantes')}
              trailing={<span className="flex gap-1"><Button size="sm" variant="ghost" onClick={() => setEditing(group)}>Editar</Button><Button size="sm" variant="ghost" onClick={() => setRemoving(group)}>Borrar</Button></span>} />
          ))}
        </ListGroup>
      )}
      {editing && (
        <GroupDialog
          group={editing === 'new' ? null : editing}
          members={members}
          onClose={() => setEditing(null)}
          onSaved={saved => setGroups(list => {
            const rest = (list ?? []).filter(item => item.id !== saved.id)
            return [...rest, saved].sort((a, b) => a.name.localeCompare(b.name, 'es'))
          })}
        />
      )}
      <ConfirmDialog
        open={!!removing}
        onOpenChange={open => { if (!open) setRemoving(null) }}
        title="¿Borrar este grupo?"
        description={removing ? `${removing.name}. Las notificaciones que ya se enviaron no cambian.` : ''}
        confirmLabel="Borrar grupo"
        failure="No pudimos borrar el grupo."
        onConfirm={async () => {
          if (!removing) return
          await deleteNoticeGroup(removing.id)
          setGroups(list => (list ?? []).filter(item => item.id !== removing.id))
        }}
      />
    </div>
  )
}

function GroupDialog({ group, members, onClose, onSaved }: { group: NoticeGroup | null; members: Member[] | null; onClose: () => void; onSaved: (group: NoticeGroup) => void }) {
  const [name, setName] = useState(group?.name ?? '')
  const [uids, setUids] = useState<string[]>(group?.members.map(member => member.uid) ?? [])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function save() {
    setBusy(true)
    setError(null)
    try {
      const id = await saveNoticeGroup({ ...(group ? { id: group.id } : {}), name: name.trim(), uids })
      const byUid = new Map((members ?? []).map(member => [member.uid, member]))
      onSaved({
        id, name: name.trim(), updatedAt: Date.now(),
        members: uids.map(uid => ({ uid, name: byUid.get(uid)?.fullName ?? 'Estudiante', courseId: byUid.get(uid)?.curso ?? null })),
      })
      onClose()
    } catch (failure) {
      setError(describeError(failure, 'No pudimos guardar el grupo.'))
      setBusy(false)
    }
  }

  return (
    <Dialog open onOpenChange={open => { if (!open && !busy) onClose() }}>
      <DialogContent title={group ? 'Editar grupo' : 'Nuevo grupo'}>
        <div className="flex flex-col gap-4">
          <Input label="Nombre" placeholder="Selección de básquetbol" value={name} maxLength={40} onChange={event => setName(event.target.value)} />
          {members ? <StudentPicker members={members} selected={uids} onChange={setUids} /> : <Skeleton label="Cargando estudiantes" lines={2} />}
          <Alert tone="danger" title="No se guardó" open={!!error}>{error}</Alert>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" disabled={busy} onClick={onClose}>Cancelar</Button>
            <Button loading={busy} disabled={!name.trim() || uids.length === 0} onClick={() => void save()}>Guardar grupo</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
