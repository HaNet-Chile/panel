import { HeartHandshake } from 'lucide-react'
import { useState } from 'react'
import { Alert } from '@/components/arc/alert/alert'
import { Badge } from '@/components/arc/badge/badge'
import { Button } from '@/components/arc/button/button'
import { EmptyState } from '@/components/arc/empty-state/empty-state'
import { Skeleton } from '@/components/arc/skeleton/skeleton'
import { ConfirmDialog } from '@/components/common/confirm-dialog'
import type { AdminInstitution } from '@/lib/hnt-admin'
import { listGuardians, removeGuardian, type GuardianLink } from '@/lib/people-admin'
import { useLoad } from '@/lib/use-load'

const RELATION: Record<GuardianLink['relation'], string> = { madre: 'Madre', padre: 'Padre', apoderado: 'Apoderado', tutor: 'Tutor' }

function dateText(ms: number | null) {
  return ms ? new Date(ms).toLocaleDateString('es-CL', { day: 'numeric', month: 'short', year: 'numeric' }) : null
}

/**
 * HaNet Familias desde la institución (adminListGuardians, adminRemoveGuardian):
 * quién es apoderado de quién y, si un vínculo está mal, quitarlo. Al
 * apoderado le llega un aviso. Nunca se ve lo que el apoderado revisó.
 */
export function FamiliesPanel({ institution }: { institution: Pick<AdminInstitution, 'id'> }) {
  const { data, setData, error, retry } = useLoad(() => listGuardians(institution.id), [institution.id], 'No pudimos cargar los vínculos de familia.')
  const [removing, setRemoving] = useState<GuardianLink | null>(null)

  if (error) return <Alert tone="danger" title="No pudimos cargar los vínculos">{error} <button type="button" className="font-medium underline underline-offset-2" onClick={retry}>Reintentar</button></Alert>
  if (!data) return <Skeleton label="Cargando vínculos de familia" lines={4} />
  if (data.length === 0) {
    return <EmptyState icon={<HeartHandshake />} title="Todavía no hay familias vinculadas" description="Cuando un estudiante invite a su madre, padre o apoderado desde la app, el vínculo aparecerá aquí." />
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="max-w-2xl text-(--text-secondary)">Quien está vinculado ve el Calendar del curso, las clases de hoy y las notas ya publicadas de su estudiante. Si un vínculo está mal, quítalo: a esa persona le llega un aviso.</p>
      <div className="overflow-x-auto rounded-(--radius-surface) bg-(--surface) shadow-(--shadow-raised)">
        <table className="w-full text-left">
          <thead className="border-b border-(--border) text-(length:--text-sm) text-(--text-secondary)">
            <tr>
              <th scope="col" className="px-5 py-3 font-medium">Estudiante</th>
              <th scope="col" className="hidden px-5 py-3 font-medium sm:table-cell">Familia</th>
              <th scope="col" className="hidden px-5 py-3 font-medium md:table-cell">Estado</th>
              <th scope="col" className="px-5 py-3"><span className="sr-only">Acciones</span></th>
            </tr>
          </thead>
          <tbody>
            {data.map(link => (
              <tr key={`${link.guardianUid}-${link.studentUid}`} className="border-t border-(--border-subtle) first:border-t-0">
                <td className="px-5 py-3 sm:min-w-44">
                  <span className="flex flex-col">
                    <span className="font-medium [overflow-wrap:anywhere]">{link.studentName}</span>
                    <span className="text-(length:--text-sm) text-(--text-muted)">{link.studentCourse ?? 'Sin curso'}</span>
                    <span className="mt-2 text-(length:--text-sm) [overflow-wrap:anywhere] text-(--text-secondary) sm:hidden">{link.guardianName} · {RELATION[link.relation]}</span>
                  </span>
                </td>
                <td className="hidden min-w-52 px-5 py-3 sm:table-cell">
                  <span className="flex flex-col">
                    <span className="[overflow-wrap:anywhere]">{link.guardianName} <span className="text-(--text-muted)">· {RELATION[link.relation]}</span></span>
                    <span className="text-(length:--text-sm) [overflow-wrap:anywhere] text-(--text-muted)">{link.guardianEmail ?? ''}</span>
                  </span>
                </td>
                <td className="hidden px-5 py-3 whitespace-nowrap md:table-cell">
                  {link.status === 'active'
                    ? <span className="text-(length:--text-sm) text-(--text-secondary)">Desde {dateText(link.since) ?? '—'}</span>
                    : <Badge size="sm">Esperando al estudiante</Badge>}
                </td>
                <td className="px-5 py-3 text-right"><Button size="sm" variant="ghost" onClick={() => setRemoving(link)}>Quitar</Button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ConfirmDialog
        open={!!removing}
        onOpenChange={open => { if (!open) setRemoving(null) }}
        title="¿Quitar este vínculo?"
        description={removing ? `${removing.guardianName} deja de ver la información de ${removing.studentName}. Para volver, el estudiante tendría que generar un código nuevo.` : ''}
        confirmLabel="Quitar vínculo"
        failure="No pudimos quitar el vínculo."
        onConfirm={async () => {
          if (!removing) return
          await removeGuardian(institution.id, removing.guardianUid, removing.studentUid)
          setData(list => (list ?? []).filter(item => item !== removing))
        }}
      />
    </div>
  )
}
