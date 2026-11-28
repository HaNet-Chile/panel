import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { Alert } from '@/components/arc/alert/alert'
import { Button } from '@/components/arc/button/button'
import { Dialog, DialogContent } from '@/components/arc/dialog/dialog'
import { Input } from '@/components/arc/input/input'
import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { describeError } from '@/lib/errors'
import { deleteInstitution, purgeInstitutionNow, restoreInstitution, TRASH_DAYS, type AdminInstitution } from '@/lib/hnt-admin'
import { reloadInstitutions, removeInstitution, updateInstitution } from '@/lib/use-institutions'

function longDate(millis: number | null) {
  return millis ? new Date(millis).toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long' }) : 'pronto'
}

// Mayúsculas y espacios de más no importan (el backend compara igual).
function sameName(typed: string, name: string) {
  const clean = (value: string) => value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('es')
  return clean(typed).length > 0 && clean(typed) === clean(name)
}

/**
 * Pide escribir el nombre corto de la institución antes de algo que la saca
 * de HaNet. El botón se activa recién cuando coincide.
 */
function TypeNameDialog({ open, onOpenChange, institution, title, description, confirmLabel, onConfirm, failure, busyNote }: {
  open: boolean
  onOpenChange: (open: boolean) => void
  institution: AdminInstitution
  title: string
  description: string
  confirmLabel: string
  onConfirm: (typed: string) => Promise<unknown>
  failure: string
  /** Lo que se muestra mientras trabaja, si puede tardar. */
  busyNote?: string
}) {
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const matches = sameName(typed, institution.name)

  function close(next: boolean) {
    if (busy) return
    if (!next) {
      setTyped('')
      setError(null)
    }
    onOpenChange(next)
  }

  async function confirm() {
    if (!matches) return
    setBusy(true)
    setError(null)
    try {
      await onConfirm(typed)
      setTyped('')
      onOpenChange(false)
    } catch (problem) {
      setError(describeError(problem, failure))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent title={title} description={description}>
        <form className="flex flex-col gap-4" onSubmit={event => { event.preventDefault(); void confirm() }}>
          <Input
            label={`Escribe "${institution.name}" para confirmar`}
            value={typed}
            autoComplete="off"
            spellCheck={false}
            disabled={busy}
            onChange={event => setTyped(event.target.value)}
          />
          <Alert tone="info" title={busyNote ?? ""} open={busy && !!busyNote} />
          <Alert tone="danger" title="No se pudo completar" open={!!error}>{error}</Alert>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" disabled={busy} onClick={() => close(false)}>Cancelar</Button>
            <Button type="submit" variant="danger" loading={busy} disabled={!matches}>{confirmLabel}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/** Pestaña "Eliminar" de una institución en uso: la manda a la papelera. */
export function DeletePanel({ institution }: { institution: AdminInstitution }) {
  const [open, setOpen] = useState(false)

  return (
    <section className="flex flex-col gap-5 rounded-(--radius-surface) bg-(--surface) p-6 shadow-(--shadow-raised)">
      <div className="flex flex-col gap-1">
        <h2 className="text-(length:--text-lg) font-semibold">Eliminar institución</h2>
        <p className="max-w-2xl text-(--text-secondary)">
          Pasa a la papelera por {TRASH_DAYS} días. Mientras tanto HaNet queda cerrado para todas sus personas, incluida su administración y sus docentes, y el código de invitación deja de funcionar. En esos días la puedes restaurar tal como estaba.
        </p>
        <p className="max-w-2xl text-(--text-secondary)">
          Después se borra sola con todo lo suyo: nómina, Halls, notas, tareas y archivos, horarios, Calendar, eventos, Feed, Aniversario, avisos, escudo y banner. Los HaNet ID no se borran: cada persona queda desvinculada y puede unirse a otra institución.
        </p>
      </div>
      <Button variant="danger" className="self-start" onClick={() => setOpen(true)}>Eliminar institución</Button>
      <TypeNameDialog
        open={open}
        onOpenChange={setOpen}
        institution={institution}
        title={`¿Eliminar ${institution.name}?`}
        description={`Se cierra al tiro para sus personas y se borra en ${TRASH_DAYS} días. Hasta entonces la puedes restaurar.`}
        confirmLabel="Mandar a la papelera"
        failure="No pudimos eliminar la institución. Inténtalo nuevamente."
        onConfirm={async (typed) => {
          updateInstitution(institution.id, { deletion: await deleteInstitution(institution.id, typed) })
        }}
      />
    </section>
  )
}

/** Lo que muestra el detalle de una institución que está en la papelera. */
export function TrashPanel({ institution }: { institution: AdminInstitution }) {
  const navigate = useNavigate()
  const [restoring, setRestoring] = useState(false)
  const [purging, setPurging] = useState(false)
  const deletion = institution.deletion
  if (!deletion) return null

  return (
    <section className="flex flex-col gap-5 rounded-(--radius-surface) bg-(--surface) p-6 shadow-(--shadow-raised)">
      <Alert tone="warning" title={deletion.purging ? 'Se está borrando' : 'En la papelera'}>
        {deletion.purging
          ? 'Ya empezó a borrarse y no se puede restaurar. Si quedó a medias, termina esta noche o con "Eliminar ahora".'
          : `HaNet está cerrado para todas sus personas y el código de invitación no funciona. Se borra sola el ${longDate(deletion.purgeAt)}.`}
      </Alert>
      <div className="flex flex-wrap gap-2">
        {!deletion.purging && <Button variant="secondary" onClick={() => setRestoring(true)}>Restaurar</Button>}
        <Button variant="danger" onClick={() => setPurging(true)}>Eliminar ahora</Button>
      </div>
      <ConfirmDialog
        open={restoring}
        onOpenChange={setRestoring}
        tone="primary"
        title={`¿Restaurar ${institution.name}?`}
        description="Vuelve tal como estaba: sus personas, el código de invitación y el cierre que tenía antes, si tenía uno."
        confirmLabel="Restaurar"
        failure="No pudimos restaurar la institución. Inténtalo nuevamente."
        onConfirm={async () => {
          await restoreInstitution(institution.id)
          await reloadInstitutions()
        }}
      />
      <TypeNameDialog
        open={purging}
        onOpenChange={setPurging}
        institution={institution}
        title={`¿Borrar ${institution.name} para siempre?`}
        description="Se borra ahora con todo lo suyo y sus personas quedan desvinculadas. Esto no se puede deshacer."
        confirmLabel="Borrar para siempre"
        failure="No pudimos terminar de borrarla. Lo que alcanzó a borrarse ya no está; vuelve a intentarlo para terminar."
        busyNote="Borrando. Con una institución grande puede tardar unos minutos; no cierres esta página."
        onConfirm={async (typed) => {
          await purgeInstitutionNow(institution.id, typed)
          removeInstitution(institution.id)
          void navigate({ to: '/instituciones' })
        }}
      />
    </section>
  )
}
