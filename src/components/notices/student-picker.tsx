import { X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { SearchField } from '@/components/arc/search-field/search-field'
import type { Member } from '@/lib/hnt-admin'

const STAFF = ['Profesor', 'Admin', 'HNT']

/** Elegir estudiantes uno por uno (vinculados, sin docentes), para un aviso o un grupo. */
export function StudentPicker({ members, selected, onChange, max = 300 }: { members: Member[]; selected: string[]; onChange: (uids: string[]) => void; max?: number }) {
  const [search, setSearch] = useState('')
  const students = useMemo(() => members.filter(member => member.uid && !STAFF.includes(member.role ?? '')), [members])
  const byUid = useMemo(() => new Map(students.map(member => [member.uid as string, member])), [students])
  const term = search.trim().toLocaleLowerCase('es')
  const results = term ? students.filter(member => `${member.fullName} ${member.curso}`.toLocaleLowerCase('es').includes(term)).slice(0, 8) : []
  const toggle = (uid: string) => onChange(selected.includes(uid) ? selected.filter(item => item !== uid) : selected.length < max ? [...selected, uid] : selected)

  return (
    <div className="flex flex-col gap-3">
      <SearchField label="Buscar estudiante" value={search} onValueChange={setSearch} placeholder="Nombre o curso" className="w-full" />
      {results.length > 0 && (
        <ul className="flex flex-col overflow-hidden rounded-(--radius-panel) bg-(--surface-muted)">
          {results.map(member => {
            const on = selected.includes(member.uid as string)
            return (
              <li key={member.uid}>
                <button type="button" aria-pressed={on} onClick={() => toggle(member.uid as string)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors duration-(--duration-fast) hover:bg-(--row-hover)">
                  <span className="flex min-w-0 flex-col"><span className="truncate">{member.fullName}</span><span className="text-(length:--text-sm) text-(--text-muted)">{member.curso}</span></span>
                  <span className="text-(length:--text-sm) text-(--text-secondary)">{on ? 'Elegido' : 'Elegir'}</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {term && results.length === 0 && <p className="text-(length:--text-sm) text-(--text-muted)">Nadie vinculado coincide.</p>}
      {selected.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Estudiantes elegidos">
          {selected.map(uid => (
            <li key={uid}>
              <button type="button" onClick={() => toggle(uid)} className="inline-flex h-8 items-center gap-1.5 rounded-full bg-(--selected) pr-2.5 pl-3.5 text-(length:--text-sm) text-(--selected-foreground)">
                {byUid.get(uid)?.fullName ?? 'Estudiante'}<X aria-label="Quitar" className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
