import { createFileRoute, Link } from '@tanstack/react-router'
import { Check, KeyRound, Users } from 'lucide-react'
import { Badge } from '@/components/arc/badge/badge'
import { Skeleton } from '@/components/arc/skeleton/skeleton'
import { ListGroup, ListRow } from '@/components/common/list'
import { PageHeader } from '@/components/common/page-header'
import { InstitutionMark } from '@/components/admin/institution-mark'
import { ROLE_LABEL, useAuth, type PanelRole } from '@/lib/auth'
import { plural, type AdminInstitution } from '@/lib/hnt-admin'
import { navFor, type NavItem } from '@/lib/nav'
import { useInstitutions } from '@/lib/use-institutions'

export const Route = createFileRoute('/_panel/')({
  component: HomePage,
})


function today() {
  const text = new Date().toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long' })
  return text.charAt(0).toLocaleUpperCase('es') + text.slice(1)
}

function HomePage() {
  const { user, role, courseId } = useAuth()
  const name = user?.displayName?.split(' ')[0]
  return (
    <div className="flex flex-col gap-10">
      <PageHeader
        eyebrow={<>{today()}{role ? ` · ${ROLE_LABEL[role]}` : ''}{courseId && role !== 'HNT' ? ` · ${courseId}` : ''}</>}
        title={name ? `Hola, ${name}` : 'Hola'}
      />
      {role === 'HNT' ? <HntHome /> : null}
      <StaffHome role={role} courseId={courseId} />
    </div>
  )
}

function HntHome() {
  const { institutions, loaded, error } = useInstitutions()

  if (!loaded) return error ? <p className="text-(--danger)">{error}</p> : <Skeleton label="Cargando resumen" lines={5} />

  const people = institutions.reduce((sum, item) => sum + item.rosterCount, 0)
  const todo = [
    ...institutions.filter(item => item.rosterCount === 0).map(item => ({ item, kind: 'roster' as const })),
    ...institutions.filter(item => !item.hasInviteCode).map(item => ({ item, kind: 'code' as const })),
  ]

  return (
    <div className="grid items-start gap-x-8 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
      <ListGroup
        title="Por hacer"
        aside={todo.length > 0 ? <Badge tone="info" size="sm">{todo.length}</Badge> : null}
      >
        {todo.length === 0 ? (
          <ListRow icon={<Check />} title="Todo al día" description="Todas las instituciones tienen nómina y código." />
        ) : (
          todo.slice(0, 6).map(({ item, kind }) => (
            <ListRow
              key={`${kind}-${item.id}`}
              icon={kind === 'code' ? <KeyRound /> : <Users />}
              title={kind === 'code' ? 'Generar código' : 'Cargar nómina'}
              description={item.name}
              link={props => <Link to="/instituciones/$institutionId" params={{ institutionId: item.id }} {...props} />}
            />
          ))
        )}
      </ListGroup>

      <section className="flex min-w-0 flex-col gap-3">
        <div className="flex items-baseline justify-between gap-3 px-1">
          <h2 className="text-(length:--text-base) font-semibold">Personas en nómina</h2>
          <p className="text-(length:--text-sm) text-(--text-muted)">
            {plural(institutions.length, 'institución', 'instituciones')}
          </p>
        </div>
        <div className="flex flex-col gap-5 rounded-(--radius-surface) bg-(--surface) p-5 shadow-(--shadow-raised)">
          <p className="font-heading text-(length:--text-4xl) leading-none font-semibold tracking-(--tracking-display) tabular-nums">
            {people.toLocaleString('es-CL')}
            <span className="ml-2 font-sans text-(length:--text-sm) font-normal tracking-normal text-(--text-muted)">{people === 1 ? 'persona' : 'personas'}</span>
          </p>
          {institutions.length === 0
            ? <p className="text-(--text-secondary)">Aún no hay instituciones. Crea la primera desde <Link to="/instituciones" className="text-(--foreground) underline underline-offset-2">Instituciones</Link>.</p>
            : <RosterBars institutions={institutions} />}
        </div>
      </section>
    </div>
  )
}

// Cuánta gente tiene cada institución en su nómina, de mayor a menor.
function RosterBars({ institutions }: { institutions: AdminInstitution[] }) {
  const sorted = [...institutions].sort((a, b) => b.rosterCount - a.rosterCount).slice(0, 6)
  const max = Math.max(1, ...sorted.map(item => item.rosterCount))
  return (
    <ul className="-mx-2 flex flex-col">
      {sorted.map(item => (
        <li key={item.id}>
          <Link
            to="/instituciones/$institutionId"
            params={{ institutionId: item.id }}
            className="grid grid-cols-[auto_minmax(0,1fr)_3.5rem] items-center gap-x-3 gap-y-1.5 rounded-(--radius-control) px-2 py-2 transition-colors duration-(--duration-fast) hover:bg-(--row-hover)"
          >
            <InstitutionMark institution={item} size="sm" />
            <span className="flex min-w-0 flex-col gap-1.5">
              <span className="flex items-center gap-2">
                <span className="truncate text-(length:--text-sm) font-medium">{item.name}</span>
                {!item.hasInviteCode && <Badge size="sm">Sin código</Badge>}
              </span>
              <span className="h-1 overflow-hidden rounded-full bg-(--surface-muted)">
                <span
                  className="block h-full rounded-full bg-(--selected) transition-[width] duration-(--duration-slow) ease-(--ease-enter)"
                  style={{ width: `${item.rosterCount === 0 ? 0 : Math.max(4, (item.rosterCount / max) * 100)}%` }}
                />
              </span>
            </span>
            <span className="text-right text-(length:--text-sm) tabular-nums text-(--text-secondary)">{item.rosterCount.toLocaleString('es-CL')}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

// Qué se hace en cada sección, para los accesos del inicio.
const AREA_COPY: Partial<Record<NavItem['to'], (role: PanelRole, courseId: string | null) => string>> = {
  '/instituciones': () => 'Códigos, nóminas, roles y módulos.',
  '/estado': () => 'Abrir o cerrar HaNet para todos.',
  '/institucion': () => 'Personas, roles, nómina y código de tu institución.',
  '/halls': () => 'Anuncios, tareas, material, evaluaciones y notas.',
  '/revisar': () => 'Las entregas que faltan por revisar.',
  '/eventos': role => (role === 'HNT' ? 'Eventos de la ciudad y de cada institución.' : 'Los eventos de tu institución y sus inscritos.'),
  '/directivas': () => 'La directiva de cada curso.',
  '/calendario': (_role, courseId) => `Lo que viene en ${courseId ?? 'tu curso'}.`,
  '/seguridad': () => 'Segundo paso y códigos de respaldo.',
}

function StaffHome({ role, courseId }: { role: PanelRole | null; courseId: string | null }) {
  if (!role) return null
  const groups = navFor(role, courseId).filter(group => group.label)
  return (
    <div className="grid items-start gap-x-8 gap-y-10 [grid-template-columns:repeat(auto-fit,minmax(min(100%,22rem),1fr))]">
      {groups.map(group => (
        <ListGroup key={group.label} title={group.label}>
          {group.items.map(item => (
            <ListRow
              key={item.to}
              icon={<item.icon aria-hidden="true" />}
              title={item.label}
              description={AREA_COPY[item.to]?.(role, courseId)}
              link={props => <Link to={item.to} {...props} />}
            />
          ))}
        </ListGroup>
      ))}
    </div>
  )
}
