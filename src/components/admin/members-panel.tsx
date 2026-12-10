import { Users } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Alert } from '@/components/arc/alert/alert'
import { Avatar } from '@/components/arc/avatar/avatar'
import { Badge } from '@/components/arc/badge/badge'
import { Button } from '@/components/arc/button/button'
import { Dialog, DialogContent } from '@/components/arc/dialog/dialog'
import { Input } from '@/components/arc/input/input'
import { EmptyState } from '@/components/arc/empty-state/empty-state'
import { SearchField } from '@/components/arc/search-field/search-field'
import { Select } from '@/components/arc/select/select'
import SegmentedControl from '@/components/arc/segmented-control/segmented-control'
import { Skeleton } from '@/components/arc/skeleton/skeleton'
import { useAuth } from '@/lib/auth'
import { describeError } from '@/lib/errors'
import {
  listMembers, MEMBER_ROLES, plural, setMemberBlocked, setMemberRole, setPendingRole, unlinkMember,
  type AdminInstitution, type Member, type MemberRole,
} from '@/lib/hnt-admin'
import { removeRosterEntry, updateRosterEntry } from '@/lib/people-admin'

const ROLE_NOTES: Record<MemberRole, string> = {
  Estudiante: 'Ve el calendario de su curso.',
  Directiva: 'Directiva de curso. Publica en el calendario de su curso.',
  CEE: 'Centro de estudiantes. Organiza eventos, alianzas y avisos de la institución, y nombra directivas.',
  Profesor: 'Docente. Crea Halls en ClassHall y publica en ellos. Entra al área Docente del panel.',
  Admin: 'Administración de la institución. Maneja personas, nómina y código en el panel.',
  HNT: 'Equipo HaNet. Maneja todas las instituciones.',
}

// La tabla crece de a una página; el buscador encuentra el resto.
const PAGE_ROWS = 50

type Filter = 'todas' | 'vinculadas' | 'sin-vincular' | 'bloqueadas'
const FILTERS: Record<Filter, (member: Member) => boolean> = {
  todas: () => true,
  vinculadas: member => !!member.uid && !member.blocked,
  'sin-vincular': member => !member.uid,
  bloqueadas: member => !!member.blocked,
}

/**
 * Personas y roles. El equipo HaNet ve todo; la Administración, su liceo
 * (nombra hasta Profesor); el CEE, solo quiénes vincularon, para nombrar
 * directivas. El backend decide; esto solo dibuja lo que cada uno puede hacer.
 */
export function MembersPanel({ institution }: { institution: Pick<AdminInstitution, 'id'> }) {
  const { user, role: myRole } = useAuth()
  const [grants, setGrants] = useState<MemberRole[]>([...MEMBER_ROLES])
  const [members, setMembers] = useState<Member[]>([])
  const [truncated, setTruncated] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<Filter>('todas')
  const [visible, setVisible] = useState(PAGE_ROWS)
  const [selected, setSelected] = useState<Member | null>(null)

  useEffect(() => {
    let active = true
    listMembers(institution.id)
      .then(result => {
        if (!active) return
        // El CEE solo trabaja con quienes ya vincularon (el backend ya los filtra).
        setMembers(myRole === 'CEE' ? result.members.filter(member => member.uid) : result.members)
        setTruncated(result.truncated)
        if (result.grants) setGrants(result.grants)
      })
      .catch(failure => { if (active) setError(describeError(failure, 'No pudimos cargar las personas. Inténtalo nuevamente.')) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [attempt, institution.id, myRole])

  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase('es')
    return members.filter(member => FILTERS[filter](member)
      && (!term || `${member.fullName} ${member.curso} ${member.email ?? ''} ${member.role ?? ''}`.toLocaleLowerCase('es').includes(term)))
  }, [members, search, filter])

  const replace = (updated: Member) => {
    setMembers(list => list.map(member => (member.rut === updated.rut ? updated : member)))
    setSelected(current => (current?.rut === updated.rut ? updated : current))
  }

  if (loading) return <Skeleton label="Cargando personas" lines={5} />
  if (error) {
    return (
      <Alert tone="danger" title="No pudimos cargar las personas">
        {error}{' '}
        <button type="button" className="font-medium text-(--foreground) underline underline-offset-2" onClick={() => { setLoading(true); setError(null); setAttempt(count => count + 1) }}>Reintentar</button>
      </Alert>
    )
  }
  const cee = myRole === 'CEE'
  if (members.length === 0) {
    return cee
      ? <EmptyState icon={<Users />} title="Todavía nadie vinculó su HaNet ID" description="Cuando tus compañeros se vinculen desde la app, aparecerán aquí." />
      : <EmptyState icon={<Users />} title="La nómina está vacía" description="Cárgala en la pestaña Cargar nómina para que las personas puedan vincularse." />
  }

  const linked = members.filter(member => member.uid).length
  const count = (key: Filter) => members.filter(FILTERS[key]).length
  const share = Math.round((linked / members.length) * 100)

  return (
    <div className="flex flex-col gap-5">
      {!cee && <section className="flex flex-col gap-3 rounded-(--radius-surface) bg-(--surface) p-5 shadow-(--shadow-raised)">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p><span className="font-heading text-(length:--text-2xl) font-medium tabular-nums">{share}%</span> <span className="text-(--text-secondary)">vinculó su HaNet ID</span></p>
          <p className="text-(length:--text-sm) text-(--text-secondary) tabular-nums">
            {linked.toLocaleString('es-CL')} de {plural(members.length, 'persona', 'personas')}{truncated ? ' · se muestran las primeras 1.000' : ''}
          </p>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-(--surface-muted)" role="meter" aria-label="Personas vinculadas" aria-valuemin={0} aria-valuemax={members.length} aria-valuenow={linked}>
          <div className="h-full rounded-full bg-(--accent) transition-[width] duration-(--duration-slow) ease-(--ease-enter)" style={{ width: `${share}%` }} />
        </div>
      </section>}

      <div className="flex flex-wrap items-end justify-between gap-4">
        {!cee && <SegmentedControl
          label="Filtrar personas"
          value={filter}
          onValueChange={value => { setFilter(value as Filter); setVisible(PAGE_ROWS) }}
          options={[
            { value: 'todas', label: `Todas ${count('todas')}` },
            { value: 'vinculadas', label: `Vinculadas ${count('vinculadas')}` },
            { value: 'sin-vincular', label: `Sin vincular ${count('sin-vincular')}` },
            { value: 'bloqueadas', label: `Bloqueadas ${count('bloqueadas')}` },
          ]}
        />}
        {/* El ancho va en un contenedor: SearchField pone className en el campo, no en su caja. */}
        <div className="w-full sm:w-72">
        <SearchField label="Buscar persona" value={search} onValueChange={value => { setSearch(value); setVisible(PAGE_ROWS) }} placeholder={cee ? 'Nombre, curso o rol' : 'Nombre, curso, correo o rol'} className="w-full" />
        </div>
      </div>

      <div className="overflow-x-auto rounded-(--radius-surface) bg-(--surface) shadow-(--shadow-raised)">
        <table className="w-full text-left">
          <thead className="border-b border-(--border) text-(length:--text-sm) text-(--text-secondary)">
            <tr>
              <th scope="col" className="px-5 py-3 font-medium">Nombre</th>
              <th scope="col" className="hidden px-5 py-3 font-medium sm:table-cell">Curso</th>
              {!cee && <th scope="col" className="hidden px-5 py-3 font-medium md:table-cell">Correo</th>}
              <th scope="col" className="px-5 py-3 font-medium">Rol</th>
            </tr>
          </thead>
          <tbody>
            {filtered.slice(0, visible).map(member => {
              const isLinked = !!member.uid
              const openable = isLinked || !cee
              return (
                <tr
                  key={member.rut}
                  onClick={openable ? () => setSelected(member) : undefined}
                  className={`border-t border-(--border-subtle) first:border-t-0 transition-colors duration-(--duration-fast) ${openable ? 'cursor-pointer hover:bg-(--row-hover)' : ''}`}
                >
                  <td className="min-w-48 px-5 py-3">
                    <span className="flex items-center gap-3">
                      <Avatar name={member.fullName} size="sm" className={`shrink-0 ${isLinked ? '' : 'opacity-60'}`} />
                      <span className="flex min-w-0 flex-col">
                        {openable
                          ? <button type="button" onClick={event => { event.stopPropagation(); setSelected(member) }} className={`text-left ${isLinked ? 'font-medium' : 'text-(--text-muted)'}`}>{member.fullName}</button>
                          : <span className="text-(--text-muted)">{member.fullName}</span>}
                        <span className="text-(length:--text-sm) text-(--text-secondary) sm:hidden">{member.curso}</span>
                      </span>
                    </span>
                  </td>
                  <td className="hidden max-w-56 px-5 py-3 text-(--text-secondary) sm:table-cell">{member.curso}</td>
                  {!cee && <td className="hidden min-w-56 max-w-72 px-5 py-3 [overflow-wrap:anywhere] text-(--text-secondary) md:table-cell">{member.email ?? '—'}</td>}
                  <td className="px-5 py-3 whitespace-nowrap"><RoleBadge member={member} /></td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {filtered.length === 0 && <p className="text-(--text-secondary)">Nadie coincide con esa búsqueda.</p>}
      {filtered.length > visible && (
        <Button variant="secondary" onClick={() => setVisible(count => count + PAGE_ROWS)} className="self-start">
          Mostrar {Math.min(PAGE_ROWS, filtered.length - visible)} más de {filtered.length.toLocaleString('es-CL')}
        </Button>
      )}

      <MemberDialog
        member={selected}
        isSelf={!!selected && selected.uid === user?.uid}
        grants={grants}
        canBlock={myRole === 'HNT'}
        canUnlink={myRole === 'HNT' || myRole === 'Admin'}
        canEditRoster={myRole === 'HNT' || myRole === 'Admin'}
        institutionId={institution.id}
        courses={[...new Set(members.map(member => member.curso))].sort((a, b) => a.localeCompare(b, 'es'))}
        onClose={() => setSelected(null)}
        onChange={replace}
        onRemove={rut => { setMembers(list => list.filter(member => member.rut !== rut)); setSelected(null) }}
      />
    </div>
  )
}

function RoleBadge({ member }: { member: Member }) {
  if (member.blocked) return <Badge tone="warning" size="sm">Bloqueada</Badge>
  // Rol que se le pone al vincularse (lo deja el asistente de institución nueva).
  if (!member.uid && member.pendingRole) return <Badge size="sm">{member.pendingRole} al unirse</Badge>
  if (!member.uid) return <span className="text-(length:--text-sm) text-(--text-muted)">Sin vincular</span>
  // Estudiante es lo común; los demás roles tienen permisos y se marcan.
  return member.role === 'Estudiante'
    ? <span className="text-(length:--text-sm) text-(--text-secondary)">{member.role}</span>
    : <Badge size="sm">{member.role}</Badge>
}

type Confirm = 'block' | 'unlink' | 'edit' | 'remove' | null

function MemberDialog({ member, isSelf, grants, canBlock, canUnlink, canEditRoster, institutionId, courses, onClose, onChange, onRemove }: {
  member: Member | null
  isSelf: boolean
  grants: MemberRole[]
  canBlock: boolean
  canUnlink: boolean
  canEditRoster: boolean
  institutionId: string
  courses: string[]
  onClose: () => void
  onChange: (member: Member) => void
  onRemove: (rut: string) => void
}) {
  const [confirm, setConfirm] = useState<Confirm>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Mantiene el contenido mientras el diálogo se anima al cerrar.
  const [shown, setShown] = useState<Member | null>(member)
  if (member && member !== shown) setShown(member)

  const close = () => {
    if (busy) return
    setConfirm(null)
    setError(null)
    onClose()
  }

  // El rol nuevo se ve al tiro y se revierte si no se guarda.
  const changeRole = async (role: MemberRole) => {
    if (!shown?.uid || busy || role === shown.role) return
    const previous = shown
    onChange({ ...shown, role })
    setBusy(true)
    setError(null)
    try {
      await setMemberRole(shown.uid, role)
    } catch (failure) {
      onChange(previous)
      setError(describeError(failure, 'No pudimos cambiar el rol. Inténtalo nuevamente.'))
    } finally {
      setBusy(false)
    }
  }

  const toggleBlocked = async () => {
    if (!shown?.uid || busy) return
    const blocked = !shown.blocked
    setBusy(true)
    setError(null)
    try {
      await setMemberBlocked(shown.uid, blocked)
      onChange({ ...shown, blocked })
      setConfirm(null)
    } catch (failure) {
      setError(describeError(failure, blocked ? 'No pudimos bloquear esta cuenta.' : 'No pudimos desbloquear esta cuenta.'))
    } finally {
      setBusy(false)
    }
  }

  const unlink = async () => {
    if (!shown?.uid || busy) return
    setBusy(true)
    setError(null)
    try {
      await unlinkMember(shown.uid)
      onChange({ ...shown, uid: null, role: null })
      setConfirm(null)
      setBusy(false)
      onClose()
    } catch (failure) {
      setError(describeError(failure, 'No pudimos desvincular a esta persona.'))
      setBusy(false)
    }
  }

  const changePending = async (next: MemberRole) => {
    if (!shown || shown.uid || busy) return
    const previous = shown
    const pendingRole = next === 'Estudiante' ? null : next
    onChange({ ...shown, pendingRole })
    setBusy(true)
    setError(null)
    try {
      await setPendingRole(institutionId, shown.rut, pendingRole)
    } catch (failure) {
      onChange(previous)
      setError(describeError(failure, 'No pudimos dejar el rol. Inténtalo nuevamente.'))
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!shown || busy) return
    setBusy(true)
    setError(null)
    try {
      await removeRosterEntry(institutionId, shown.rut)
      setConfirm(null)
      setBusy(false)
      onRemove(shown.rut)
    } catch (failure) {
      setError(describeError(failure, 'No pudimos sacar a esta persona de la nómina.'))
      setBusy(false)
    }
  }

  const role = shown?.role ?? 'Estudiante'
  // Un rol que no puedes dar tampoco lo puedes quitar (un Admin no cambia a otro Admin).
  const locked = !!shown?.uid && !grants.includes(role)
  const unlinkable = canUnlink && !locked
  const editable = canEditRoster && !locked && !isSelf

  return (
    <Dialog open={!!member} onOpenChange={open => { if (!open) close() }}>
      <DialogContent title={shown?.fullName ?? ''} description={shown ? [shown.curso, shown.email].filter(Boolean).join(' · ') : undefined}>
        {shown && (
          <div className="flex flex-col gap-5">
            {confirm === null && (
              <>
                {!shown.uid && <p className="text-(--text-secondary)">Todavía no vincula su HaNet ID. Puedes corregir sus datos de la nómina para que el vínculo le funcione, o dejarle un rol para cuando se una.</p>}
                {!shown.uid && canEditRoster && (
                  <Select
                    label="Rol al unirse"
                    value={shown.pendingRole ?? 'Estudiante'}
                    onValueChange={value => void changePending(value as MemberRole)}
                    options={grants.filter(item => item !== 'HNT').map(item => ({ value: item, label: item }))}
                    description="Cuando vincule su HaNet ID recibe este rol en vez de Estudiante."
                    disabled={busy}
                  />
                )}
                {shown.uid && <Select
                  label="Rol"
                  value={role}
                  onValueChange={value => void changeRole(value as MemberRole)}
                  options={(locked ? [role] : grants).map(item => ({ value: item, label: item }))}
                  description={isSelf ? 'No puedes cambiar tu propio rol.' : locked ? `${ROLE_NOTES[role]} Este rol lo cambia el equipo HaNet.` : ROLE_NOTES[role]}
                  disabled={busy || isSelf || locked}
                />}
                <Alert tone="danger" title="No se guardó el cambio" open={!!error}>{error}</Alert>
                {!isSelf && (unlinkable || canBlock || editable) && (
                  <div className="flex flex-wrap justify-end gap-3">
                    {editable && <Button variant="ghost" onClick={() => { setError(null); setConfirm('remove') }} disabled={busy}>Sacar de la nómina</Button>}
                    {editable && <Button variant="secondary" onClick={() => { setError(null); setConfirm('edit') }} disabled={busy}>Editar datos</Button>}
                    {unlinkable && shown.uid && <Button variant="ghost" onClick={() => { setError(null); setConfirm('unlink') }} disabled={busy}>Desvincular</Button>}
                    {canBlock && shown.uid && (
                      <Button variant={shown.blocked ? 'secondary' : 'danger'} onClick={() => { setError(null); setConfirm('block') }} disabled={busy}>
                        {shown.blocked ? 'Desbloquear cuenta' : 'Bloquear cuenta'}
                      </Button>
                    )}
                  </div>
                )}
              </>
            )}

            {confirm === 'block' && (
              <>
                <p className="text-(--text-secondary)">
                  {shown.blocked
                    ? 'Podrá volver a iniciar sesión en HaNet con su cuenta.'
                    : 'No podrá iniciar sesión en HaNet y su sesión abierta se cerrará. Verá la pantalla de cuenta bloqueada, con la opción de apelar por correo. Su vínculo y su rol se conservan.'}
                </p>
                <Alert tone="danger" title="No se guardó el cambio" open={!!error}>{error}</Alert>
                <div className="flex justify-end gap-3">
                  <Button variant="ghost" onClick={() => { setConfirm(null); setError(null) }} disabled={busy}>Cancelar</Button>
                  <Button variant={shown.blocked ? 'primary' : 'danger'} onClick={() => void toggleBlocked()} loading={busy}>
                    {shown.blocked ? 'Desbloquear' : 'Bloquear'}
                  </Button>
                </div>
              </>
            )}

            {confirm === 'edit' && (
              <RosterEditForm
                member={shown}
                courses={courses}
                institutionId={institutionId}
                onCancel={() => setConfirm(null)}
                onSaved={updated => { onChange(updated); setConfirm(null) }}
              />
            )}

            {confirm === 'remove' && (
              <>
                <p className="text-(--text-secondary)">
                  {shown.uid
                    ? 'Sale de la nómina y se desvincula: pierde su rol, su curso y el acceso a la institución. Conserva su HaNet ID. Si vuelve, cárgala de nuevo en la nómina.'
                    : 'Sale de la nómina y ya no podrá vincularse con su correo institucional. Si vuelve, cárgala de nuevo.'}
                </p>
                <Alert tone="danger" title="No se sacó" open={!!error}>{error}</Alert>
                <div className="flex justify-end gap-3">
                  <Button variant="ghost" onClick={() => { setConfirm(null); setError(null) }} disabled={busy}>Cancelar</Button>
                  <Button variant="danger" onClick={() => void remove()} loading={busy}>Sacar de la nómina</Button>
                </div>
              </>
            )}

            {confirm === 'unlink' && (
              <>
                <p className="text-(--text-secondary)">
                  Al desvincularla pierde su rol y el acceso al calendario de su curso. Conserva su HaNet ID y puede volver a vincularse con su correo institucional.
                </p>
                <Alert tone="danger" title="No se desvinculó" open={!!error}>{error}</Alert>
                <div className="flex justify-end gap-3">
                  <Button variant="ghost" onClick={() => { setConfirm(null); setError(null) }} disabled={busy}>Cancelar</Button>
                  <Button variant="danger" onClick={() => void unlink()} loading={busy}>Desvincular</Button>
                </div>
              </>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

/** Corrige nombres, curso o correo de la nómina. Si ya se vinculó, su curso en HaNet cambia también. */
function RosterEditForm({ member, courses, institutionId, onCancel, onSaved }: {
  member: Member
  courses: string[]
  institutionId: string
  onCancel: () => void
  onSaved: (member: Member) => void
}) {
  const [nombres, setNombres] = useState(member.nombres ?? member.fullName)
  const [apellidos, setApellidos] = useState(member.apellidos ?? '')
  const [curso, setCurso] = useState(member.curso)
  const [email, setEmail] = useState(member.email ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const emailError = email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? 'Ese correo no es válido.' : undefined
  const ready = nombres.trim() && apellidos.trim() && curso.trim() && email.trim() && !emailError
  const courseChanged = curso.trim() !== member.curso

  const save = async () => {
    setBusy(true)
    setError(null)
    try {
      const saved = await updateRosterEntry(institutionId, member.rut, { nombres: nombres.trim(), apellidos: apellidos.trim(), curso: curso.trim(), email: email.trim() })
      onSaved({ ...member, ...saved, nombres: nombres.trim(), apellidos: apellidos.trim() })
    } catch (failure) {
      setError(describeError(failure, 'No pudimos guardar los datos. Inténtalo nuevamente.'))
      setBusy(false)
    }
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={event => { event.preventDefault(); if (ready) void save() }}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Nombres" value={nombres} maxLength={80} onChange={event => setNombres(event.target.value)} />
        <Input label="Apellidos" value={apellidos} maxLength={80} onChange={event => setApellidos(event.target.value)} />
      </div>
      <Input label="Curso" value={curso} maxLength={60} list="roster-courses" onChange={event => setCurso(event.target.value)}
        description={courseChanged && member.uid ? 'Al guardar, su Calendar y sus Halls de plan común pasan al curso nuevo, y le llega un aviso.' : 'Escríbelo igual que en el resto de la nómina, por ejemplo "Segundo Medio K".'} />
      <datalist id="roster-courses">{courses.map(course => <option key={course} value={course} />)}</datalist>
      <Input label="Correo institucional" type="email" value={email} maxLength={120} error={emailError} onChange={event => setEmail(event.target.value)} />
      <Alert tone="danger" title="No se guardó" open={!!error}>{error}</Alert>
      <div className="flex justify-end gap-3">
        <Button variant="ghost" type="button" onClick={onCancel} disabled={busy}>Cancelar</Button>
        <Button type="submit" loading={busy} disabled={!ready}>Guardar datos</Button>
      </div>
    </form>
  )
}
