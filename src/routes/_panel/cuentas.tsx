import { createFileRoute, redirect } from '@tanstack/react-router'
import { UserRoundX } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Alert } from '@/components/arc/alert/alert'
import { Button } from '@/components/arc/button/button'
import { Dialog, DialogContent } from '@/components/arc/dialog/dialog'
import { Input } from '@/components/arc/input/input'
import { ListGroup, ListRow } from '@/components/common/list'
import { PageHeader } from '@/components/common/page-header'
import { describeError } from '@/lib/errors'
import { deleteAccount, findAccount, type FoundAccount } from '@/lib/people-admin'

export const Route = createFileRoute('/_panel/cuentas')({
  beforeLoad: ({ context }) => {
    if (context.auth.role !== 'HNT') throw redirect({ to: '/' })
  },
  component: AccountsPage,
})

function dateText(ms: number | null) {
  return ms ? new Date(ms).toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' }) : '—'
}

/**
 * Buscar un HaNet ID por su correo y eliminarlo para siempre (adminFindAccount,
 * adminDeleteAccount), cuando alguien pide borrar sus datos. Solo HNT. Bloquear,
 * desvincular y cambiar el rol siguen en Personas y roles de cada institución.
 */
function AccountsPage() {
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [account, setAccount] = useState<FoundAccount | null | undefined>(undefined)
  const [deleting, setDeleting] = useState(false)
  const [deleted, setDeleted] = useState<string | null>(null)

  async function search(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    setDeleted(null)
    try {
      setAccount(await findAccount(email.trim()))
    } catch (failure) {
      setError(describeError(failure, 'No pudimos buscar la cuenta.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Cuentas HaNet ID" description="Busca un HaNet ID por su correo, esté vinculado o no. Eliminarlo borra sus datos para siempre." />
      <form onSubmit={search} className="flex flex-wrap items-end gap-3">
        <div className="w-full max-w-sm"><Input label="Correo de la cuenta" type="email" value={email} maxLength={120} onChange={event => setEmail(event.target.value)} /></div>
        <Button type="submit" loading={busy} disabled={!email.trim()}>Buscar</Button>
      </form>
      <Alert tone="danger" title="No se pudo buscar" open={!!error}>{error}</Alert>
      <Alert tone="success" title="Cuenta eliminada" open={!!deleted}>{deleted}</Alert>
      {account === null && <p className="text-(--text-secondary)">No hay ningún HaNet ID con ese correo.</p>}
      {account && (
        <div className="flex max-w-2xl flex-col gap-4">
          <ListGroup title={account.name ?? account.email ?? 'Cuenta'}>
            <ListRow title="Correo" trailing={<span className="text-(--text-secondary) [overflow-wrap:anywhere]">{account.email ?? '—'}</span>} />
            <ListRow title="HaNet ID" trailing={<span className="text-(--text-secondary)">{account.username ? `@${account.username}` : '—'}</span>} />
            <ListRow title="Institución" trailing={<span className="text-(--text-secondary)">{account.institutionName ?? 'Sin vincular'}</span>} />
            <ListRow title="Rol y curso" trailing={<span className="text-(--text-secondary)">{[account.role, account.courseId].filter(Boolean).join(' · ') || '—'}</span>} />
            <ListRow title="Creada" trailing={<span className="text-(--text-secondary)">{dateText(account.createdAt)}</span>} />
            <ListRow title="Último inicio de sesión" trailing={<span className="text-(--text-secondary)">{dateText(account.lastSignInAt)}</span>} />
            {account.blocked && <ListRow title="Estado" trailing={<span className="text-(--accent)">Bloqueada</span>} />}
          </ListGroup>
          <Button variant="danger" className="self-start" onClick={() => setDeleting(true)}><UserRoundX aria-hidden="true" className="size-4" />Eliminar cuenta</Button>
        </div>
      )}
      {account && (
        <DeleteDialog
          account={account}
          open={deleting}
          onOpenChange={setDeleting}
          onDeleted={() => { setDeleted(`Borramos el HaNet ID de ${account.email} y todo lo suyo.`); setAccount(undefined); setEmail('') }}
        />
      )}
    </div>
  )
}

function DeleteDialog({ account, open, onOpenChange, onDeleted }: { account: FoundAccount; open: boolean; onOpenChange: (open: boolean) => void; onDeleted: () => void }) {
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const matches = !!account.email && typed.trim().toLowerCase() === account.email.toLowerCase()

  async function confirm() {
    setBusy(true)
    setError(null)
    try {
      await deleteAccount(account.uid, typed.trim())
      onOpenChange(false)
      onDeleted()
    } catch (failure) {
      setError(describeError(failure, 'No pudimos eliminar la cuenta.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={next => { if (!busy) { setError(null); setTyped(''); onOpenChange(next) } }}>
      <DialogContent title="¿Eliminar este HaNet ID?" description="No se puede deshacer.">
        <div className="flex flex-col gap-4">
          <p className="text-(--text-secondary)">
            Se borran la cuenta, su perfil y vínculo (su fila de la nómina queda libre), sus ajustes, dispositivos y notificaciones, sus resultados de Electividad, sus vínculos de familia, sus notas y entregas, sus inscripciones a eventos y sus archivos. Lo que publicó para otros como docente o directiva queda en la institución.
          </p>
          <Input label={`Escribe ${account.email ?? 'el correo'} para confirmar`} value={typed} onChange={event => setTyped(event.target.value)} autoComplete="off" />
          <Alert tone="danger" title="No se eliminó" open={!!error}>{error}</Alert>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" disabled={busy} onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button variant="danger" loading={busy} disabled={!matches} onClick={() => void confirm()}>Eliminar para siempre</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
