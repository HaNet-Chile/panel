import { Compass, Download } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Alert } from '@/components/arc/alert/alert'
import { Button } from '@/components/arc/button/button'
import { EmptyState } from '@/components/arc/empty-state/empty-state'
import { SearchField } from '@/components/arc/search-field/search-field'
import { Skeleton } from '@/components/arc/skeleton/skeleton'
import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { listElectividadResults, resetElectividad, type ElectividadResult } from '@/lib/electividad'
import type { AdminInstitution } from '@/lib/hnt-admin'
import { useLoad } from '@/lib/use-load'

function csvCell(value: string | number) {
  const text = String(value)
  return /[",\n;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

function download(results: ElectividadResult[], name: string) {
  const header = ['Curso', 'Nombre', 'Área 1', '%', 'Área 2', '%', 'Área 3', '%', 'Consistencia', 'Intentos', 'Fecha']
  const lines = results.map(result => [
    result.courseId, result.name,
    ...[0, 1, 2].flatMap(index => [result.top[index]?.name ?? '', result.top[index]?.percent ?? '']),
    result.consistency, result.attempts,
    result.answeredAt ? new Date(result.answeredAt).toLocaleDateString('es-CL') : '',
  ].map(csvCell).join(';'))
  const blob = new Blob([`﻿${[header.join(';'), ...lines].join('\n')}`], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = Object.assign(document.createElement('a'), { href: url, download: `Electividad ${name}.csv` })
  anchor.click()
  URL.revokeObjectURL(url)
}

/**
 * Resultados de HaNet Electividad (listElectividadResults, resetElectividad):
 * las 3 áreas de cada estudiante, para orientar la elección de electivos.
 * Borrar deja a esa persona repetir el test desde cero.
 */
export function ElectividadPanel({ institution }: { institution: Pick<AdminInstitution, 'id' | 'name'> }) {
  const { data, setData, error, retry } = useLoad(() => listElectividadResults(institution.id), [institution.id], 'No pudimos cargar los resultados.')
  const [search, setSearch] = useState('')
  const [resetting, setResetting] = useState<ElectividadResult | null>(null)
  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase('es')
    return (data ?? []).filter(result => !term || `${result.name} ${result.courseId} ${result.top.map(area => area.name).join(' ')}`.toLocaleLowerCase('es').includes(term))
  }, [data, search])

  if (error) return <Alert tone="danger" title="No pudimos cargar los resultados">{error} <button type="button" className="font-medium underline underline-offset-2" onClick={retry}>Reintentar</button></Alert>
  if (!data) return <Skeleton label="Cargando resultados" lines={4} />
  if (data.length === 0) return <EmptyState icon={<Compass />} title="Nadie ha hecho el test todavía" description="Cuando un estudiante termine HaNet Electividad en Herramientas, su resultado aparecerá aquí." />

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="w-full sm:w-72"><SearchField label="Buscar" value={search} onValueChange={setSearch} placeholder="Nombre, curso o área" className="w-full" /></div>
        <Button variant="secondary" onClick={() => download(filtered, institution.name)}><Download aria-hidden="true" className="size-4" />Descargar CSV</Button>
      </div>
      <div className="overflow-x-auto rounded-(--radius-surface) bg-(--surface) shadow-(--shadow-raised)">
        <table className="w-full text-left">
          <thead className="border-b border-(--border) text-(length:--text-sm) text-(--text-secondary)">
            <tr>
              <th scope="col" className="px-5 py-3 font-medium">Estudiante</th>
              <th scope="col" className="px-5 py-3 font-medium">Áreas</th>
              <th scope="col" className="hidden px-5 py-3 font-medium lg:table-cell">Consistencia</th>
              <th scope="col" className="px-5 py-3"><span className="sr-only">Acciones</span></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(result => (
              <tr key={result.uid} className="border-t border-(--border-subtle) first:border-t-0">
                <td className="min-w-44 px-5 py-3">
                  <span className="flex flex-col">
                    <span className="font-medium [overflow-wrap:anywhere]">{result.name || 'Sin nombre'}</span>
                    <span className="text-(length:--text-sm) text-(--text-muted)">{result.courseId || 'Sin curso'}{result.attempts > 1 ? ` · ${result.attempts} intentos` : ''}</span>
                  </span>
                </td>
                <td className="min-w-64 px-5 py-3">
                  <ol className="flex flex-col gap-0.5 text-(length:--text-sm)">
                    {result.top.map(area => <li key={area.id} className="flex justify-between gap-3"><span className="[overflow-wrap:anywhere]">{area.name}</span><span className="text-(--text-muted) tabular-nums">{area.percent}%</span></li>)}
                  </ol>
                </td>
                <td className="hidden px-5 py-3 text-(--text-secondary) tabular-nums lg:table-cell">{result.consistency}%</td>
                <td className="px-5 py-3 text-right"><Button size="sm" variant="ghost" onClick={() => setResetting(result)}>Borrar</Button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {filtered.length === 0 && <p className="text-(--text-secondary)">Nadie coincide con esa búsqueda.</p>}
      <ConfirmDialog
        open={!!resetting}
        onOpenChange={open => { if (!open) setResetting(null) }}
        title="¿Borrar este resultado?"
        description={resetting ? `Se borran todos los intentos de ${resetting.name || 'esta persona'}. Podrá hacer el test de nuevo desde cero.` : ''}
        confirmLabel="Borrar resultado"
        failure="No pudimos borrar el resultado."
        onConfirm={async () => {
          if (!resetting) return
          await resetElectividad(resetting.uid)
          setData(list => (list ?? []).filter(item => item.uid !== resetting.uid))
        }}
      />
    </div>
  )
}
