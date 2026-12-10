import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { ArrowLeft, Building2, CircleDashed } from 'lucide-react'
import { BrandingPanel } from '@/components/admin/branding-panel'
import { CityPanel } from '@/components/admin/city-panel'
import { ElectividadPanel } from '@/components/admin/electividad-panel'
import { FamiliesPanel } from '@/components/admin/families-panel'
import { PromotePanel } from '@/components/admin/promote-panel'
import { ClosurePanel } from '@/components/admin/closure-panel'
import { DeletePanel, TrashPanel } from '@/components/admin/delete-panel'
import { CodePanel } from '@/components/admin/code-panel'
import { InstitutionMark } from '@/components/admin/institution-mark'
import { MembersPanel } from '@/components/admin/members-panel'
import { ModulesPanel } from '@/components/admin/modules-panel'
import { NamePanel } from '@/components/admin/name-panel'
import { RosterPanel } from '@/components/admin/roster-panel'
import { SchoolYearPanel } from '@/components/admin/school-year-panel'
import { Button } from '@/components/arc/button/button'
import { EmptyState } from '@/components/arc/empty-state/empty-state'
import { missingSteps } from '@/components/admin/setup/steps'
import { Skeleton } from '@/components/arc/skeleton/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/arc/tabs/tabs'
import { plural, type AdminInstitution } from '@/lib/hnt-admin'
import { useInstitutions } from '@/lib/use-institutions'

export const Route = createFileRoute('/_panel/instituciones/$institutionId')({
  component: InstitutionPage,
})

function InstitutionPage() {
  const { institutionId } = Route.useParams()
  const { all, loaded } = useInstitutions()
  const institution = all.find(item => item.id === institutionId)

  const back = (
    <Link to="/instituciones" className="-ml-2 inline-flex h-8 w-fit items-center gap-1.5 rounded-full px-2 text-(length:--text-sm) text-(--text-muted) transition-colors duration-(--duration-fast) hover:bg-(--row-hover) hover:text-(--foreground)">
      <ArrowLeft aria-hidden="true" className="size-4" />
      Instituciones
    </Link>
  )

  if (!loaded) return <div className="flex flex-col gap-6">{back}<Skeleton label="Cargando institución" lines={3} avatar /></div>
  if (!institution) {
    return (
      <div className="flex flex-col gap-6">
        {back}
        <EmptyState icon={<Building2 />} title="No encontramos esa institución" description="Puede que el link esté mal o que la hayan eliminado." />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-5">
        {back}
        <div className="flex items-center gap-4">
          <InstitutionMark institution={institution} size="lg" />
          <div className="flex min-w-0 flex-col gap-1">
            <h1 className="line-clamp-2 [overflow-wrap:anywhere] font-heading text-(length:--text-3xl) leading-(--leading-display) font-semibold tracking-(--tracking-display)">{institution.name}</h1>
            <p className="line-clamp-2 text-(--text-secondary)">
              {[institution.fullName, plural(institution.rosterCount, 'persona en la nómina', 'personas en la nómina')].filter(Boolean).join(' · ')}
            </p>
          </div>
        </div>
      </div>

      {institution.deletion ? <TrashPanel institution={institution} /> : <InstitutionTabs institution={institution} />}
    </div>
  )
}

function InstitutionTabs({ institution }: { institution: AdminInstitution }) {
  return (
    <>
      <SetupNotice institution={institution} />

      <Tabs defaultValue="personas">
        <TabsList aria-label="Secciones de la institución">
          <TabsTrigger value="personas">Personas y roles</TabsTrigger>
          <TabsTrigger value="nomina">Cargar nómina</TabsTrigger>
          <TabsTrigger value="familias">Familias</TabsTrigger>
          <TabsTrigger value="electividad">Electividad</TabsTrigger>
          <TabsTrigger value="codigo">Código de invitación</TabsTrigger>
          <TabsTrigger value="modulos">Módulos</TabsTrigger>
          <TabsTrigger value="marca">Nombre, ciudad y escudo</TabsTrigger>
          <TabsTrigger value="ano">Año y cierre</TabsTrigger>
          <TabsTrigger value="eliminar">Eliminar</TabsTrigger>
        </TabsList>
        <TabsContent value="personas"><MembersPanel institution={institution} /></TabsContent>
        <TabsContent value="nomina"><RosterPanel institution={institution} /></TabsContent>
        <TabsContent value="familias"><FamiliesPanel institution={institution} /></TabsContent>
        <TabsContent value="electividad"><ElectividadPanel institution={institution} /></TabsContent>
        <TabsContent value="codigo"><CodePanel institution={institution} /></TabsContent>
        <TabsContent value="modulos"><ModulesPanel institution={institution} /></TabsContent>
        <TabsContent value="marca">
          <div className="flex flex-col gap-6">
            <NamePanel key={`${institution.name}|${institution.fullName}`} institution={institution} />
            <CityPanel key={institution.cityId ?? 'sin-ciudad'} institution={institution} />
            <BrandingPanel institution={institution} />
          </div>
        </TabsContent>
        <TabsContent value="ano">
          <div className="flex flex-col gap-6">
            <SchoolYearPanel institution={institution} />
            <PromotePanel institution={institution} />
            <ClosurePanel key={institution.closure ? 'cerrado' : 'abierto'} institution={institution} />
          </div>
        </TabsContent>
        <TabsContent value="eliminar"><DeletePanel institution={institution} /></TabsContent>
      </Tabs>
    </>
  )
}

/** Mientras falte algo del asistente (o siga cerrada para prepararla), un atajo para seguir. */
function SetupNotice({ institution }: { institution: AdminInstitution }) {
  const navigate = useNavigate()
  const missing = missingSteps(institution)
  const closed = !!institution.closure?.active
  if (missing.length === 0 && !closed) return null
  const title = missing.length === 0
    ? 'Lista para abrir'
    : missing.length === 1 ? 'Falta 1 paso para dejarla lista' : `Faltan ${missing.length} pasos para dejarla lista`
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-(--radius-panel) bg-(--surface) py-3.5 pr-3.5 pl-5">
      <CircleDashed aria-hidden="true" className="size-5 shrink-0 text-(--accent)" />
      <div className="flex min-w-[14rem] flex-1 flex-col">
        <p className="font-medium">{title}</p>
        <p className="text-(length:--text-sm) text-(--text-secondary)">
          {missing.length ? missing.map(step => step.label).join(', ') + '.' : ''}
          {closed ? ` HaNet sigue cerrado para ${institution.name}.` : ''}
        </p>
      </div>
      <Button size="sm" variant="secondary" onClick={() => void navigate({ to: '/instituciones/preparar', search: { id: institution.id } })}>Continuar la preparación</Button>
    </div>
  )
}
