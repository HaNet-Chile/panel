import { createFileRoute, redirect } from '@tanstack/react-router'
import { useState } from 'react'
import { Alert } from '@/components/arc/alert/alert'
import { Button } from '@/components/arc/button/button'
import { Input } from '@/components/arc/input/input'
import { Select } from '@/components/arc/select/select'
import { Skeleton } from '@/components/arc/skeleton/skeleton'
import { Textarea } from '@/components/arc/textarea/textarea'
import { PageHeader } from '@/components/common/page-header'
import { describeError } from '@/lib/errors'
import { plural } from '@/lib/hnt-admin'
import {
  getMorningPhrases, PHRASE_HOLES, PHRASE_KINDS, sendTestMorning, sendTestPush, setMorningPhrases,
  type PhraseKind, type PhraseSet, type TestDevice,
} from '@/lib/people-admin'
import { useLoad } from '@/lib/use-load'

export const Route = createFileRoute('/_panel/resumen')({
  beforeLoad: ({ context }) => {
    if (context.auth.role !== 'HNT') throw redirect({ to: '/' })
  },
  component: SummaryPage,
})

const MAX_PHRASE = 120

/**
 * Lo que antes se editaba en Firestore o en el Panel HNT de la app: las frases
 * del resumen "con onda" (config/morningPhrases) y las pruebas de
 * notificaciones. Solo HNT.
 */
function SummaryPage() {
  const { data, setData, error, retry } = useLoad(getMorningPhrases, [], 'No pudimos cargar las frases.')
  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Resumen y avisos" description="Las frases del resumen del día y las pruebas de notificaciones. Lo que guardes aquí se usa desde el próximo resumen, sin publicar nada." />
      {error && <Alert tone="danger" title="No pudimos cargar las frases">{error} <button type="button" className="font-medium underline underline-offset-2" onClick={retry}>Reintentar</button></Alert>}
      {!data && !error && <Skeleton label="Cargando frases" lines={6} />}
      {data && (
        <section className="flex flex-col gap-4">
          <div className="flex flex-col gap-1 px-1">
            <h2 className="text-(length:--text-lg) font-semibold">Frases del resumen con onda</h2>
            <p className="max-w-3xl text-(--text-secondary)">
              Una frase por línea. Cada mañana sale una al azar según el tipo de día; los datos (clima, pruebas, entrada) van siempre abajo. Puedes usar {PHRASE_HOLES.join(' ')}. Una frase con {'{ciudad}'}, {'{cielo}'}, {'{min}'} o {'{max}'} se salta si no hay clima. Si dejas un tipo vacío, vuelve a las frases originales.
            </p>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            {data.map(set => (
              <PhraseCard key={set.kind} set={set} onSaved={saved => setData(list => (list ?? []).map(item => (item.kind === saved.kind ? saved : item)))} />
            ))}
          </div>
        </section>
      )}
      <TestPanel />
    </div>
  )
}

function PhraseCard({ set, onSaved }: { set: PhraseSet; onSaved: (set: PhraseSet) => void }) {
  const custom = set.phrases.length > 0
  const [text, setText] = useState((custom ? set.phrases : set.defaults).join('\n'))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const [testing, setTesting] = useState(false)
  const [tested, setTested] = useState<string | null>(null)
  const lines = text.split('\n').map(line => line.trim()).filter(Boolean)
  const saved = (custom ? set.phrases : set.defaults).join('\n')
  const changed = lines.join('\n') !== saved
  const long = lines.find(line => line.length > MAX_PHRASE)
  const info = PHRASE_KINDS[set.kind]

  async function save(phrases: string[]) {
    setBusy(true)
    setError(null)
    setDone(false)
    try {
      const next = await setMorningPhrases(set.kind, phrases)
      onSaved(next)
      setText((next.phrases.length ? next.phrases : next.defaults).join('\n'))
      setDone(true)
    } catch (failure) {
      setError(describeError(failure, 'No pudimos guardar las frases.'))
    } finally {
      setBusy(false)
    }
  }

  async function test() {
    setTesting(true)
    setError(null)
    setTested(null)
    try {
      const result = await sendTestMorning(set.kind as PhraseKind)
      setTested(result.sent ? `Te llegó: "${result.title}"` : `No tienes un teléfono con notificaciones. Habría salido: "${result.title}"`)
    } catch (failure) {
      setError(describeError(failure, 'No pudimos mandar la prueba.'))
    } finally {
      setTesting(false)
    }
  }

  return (
    <article className="flex flex-col gap-4 rounded-(--radius-surface) bg-(--surface) p-5 shadow-(--shadow-raised)">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-semibold">{info.label}</h3>
        <span className="text-(length:--text-sm) text-(--text-muted)">{info.note} {custom ? 'Frases tuyas.' : 'Frases originales.'}</span>
      </div>
      <Textarea label={`Frases de ${info.label}`} rows={6} value={text} onChange={event => { setText(event.target.value); setDone(false) }}
        error={long ? `Hay una frase de más de ${MAX_PHRASE} caracteres.` : undefined}
        description={plural(lines.length, 'frase', 'frases')} />
      <Alert tone="danger" title="No se guardó" open={!!error}>{error}</Alert>
      <Alert tone="success" title="Listo. Se usan desde el próximo resumen." open={done && !changed} />
      {tested && <p className="text-(length:--text-sm) text-(--text-secondary)">{tested}</p>}
      <div className="flex flex-wrap gap-2">
        <Button size="sm" loading={busy} disabled={!changed || !!long || lines.length === 0} onClick={() => void save(lines)}>Guardar</Button>
        <Button size="sm" variant="secondary" loading={testing} disabled={changed} onClick={() => void test()}>Probar en mi teléfono</Button>
        {custom && <Button size="sm" variant="ghost" disabled={busy} onClick={() => void save([])}>Volver a las originales</Button>}
      </div>
    </article>
  )
}

const MORNING_OPTIONS = [
  ...Object.entries(PHRASE_KINDS).map(([value, item]) => ({ value, label: `Con onda: ${item.label}` })),
  { value: 'plain', label: 'Resumen simple' },
  { value: 'suspended', label: 'Clases suspendidas' },
]

function TestPanel() {
  const [username, setUsername] = useState('')
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [devices, setDevices] = useState<TestDevice[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [morning, setMorning] = useState('plain')
  const [morningBusy, setMorningBusy] = useState(false)
  const [morningDone, setMorningDone] = useState<string | null>(null)

  async function push() {
    setBusy(true)
    setError(null)
    setDevices(null)
    try {
      setDevices(await sendTestPush({ username: username.trim() || undefined, title: title.trim() || undefined, body: body.trim() || undefined }))
    } catch (failure) {
      setError(describeError(failure, 'No pudimos mandar la prueba.'))
    } finally {
      setBusy(false)
    }
  }

  async function sendMorning() {
    setMorningBusy(true)
    setError(null)
    setMorningDone(null)
    try {
      const result = await sendTestMorning(morning as PhraseKind | 'plain' | 'suspended')
      setMorningDone(result.sent ? `Te llegó: "${result.title}" · ${result.body}` : `No tienes un teléfono con notificaciones. Habría salido: "${result.title}" · ${result.body}`)
    } catch (failure) {
      setError(describeError(failure, 'No pudimos mandar la prueba.'))
    } finally {
      setMorningBusy(false)
    }
  }

  return (
    <section className="flex flex-col gap-5 rounded-(--radius-surface) bg-(--surface) p-6 shadow-(--shadow-raised)">
      <div className="flex flex-col gap-1">
        <h2 className="text-(length:--text-lg) font-semibold">Probar notificaciones</h2>
        <p className="max-w-2xl text-(--text-secondary)">Manda una notificación de prueba a ti o a un HaNet ID, para revisar que le lleguen. También queda en sus Notificaciones. Sale aunque HaNet esté cerrado.</p>
      </div>
      <div className="grid max-w-3xl gap-4 sm:grid-cols-3">
        <Input label="HaNet ID (opcional)" placeholder="Tú" value={username} maxLength={41} onChange={event => setUsername(event.target.value)} />
        <Input label="Título (opcional)" placeholder="Prueba de HaNet" value={title} maxLength={80} onChange={event => setTitle(event.target.value)} />
        <Input label="Texto (opcional)" placeholder="Si ves esto, las notificaciones funcionan." value={body} maxLength={200} onChange={event => setBody(event.target.value)} />
      </div>
      <Button className="self-start" loading={busy} onClick={() => void push()}>Mandar prueba</Button>
      {devices && (devices.length === 0
        ? <p className="text-(--text-secondary)">Esa cuenta no tiene dispositivos con notificaciones. Quedó solo en sus Notificaciones.</p>
        : <ul className="flex flex-col gap-1 text-(length:--text-sm)">
            {devices.map(device => (
              <li key={device.token} className="flex flex-wrap gap-2">
                <span className="font-medium">{device.platform}</span>
                <span className="text-(--text-muted)">{device.token}</span>
                <span className={device.ok ? 'text-(--text-secondary)' : 'text-(--accent)'}>{device.ok ? 'Enviada' : `Falló: ${device.error}`}</span>
              </li>
            ))}
          </ul>)}

      <div className="flex flex-col gap-3 border-t border-(--border-subtle) pt-5">
        <h3 className="font-semibold">Resumen del día de prueba</h3>
        <p className="max-w-2xl text-(--text-secondary)">Te manda a ti un resumen con datos inventados (Temuco, Matemática a las 8:00).</p>
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-full max-w-xs"><Select label="Tipo de resumen" options={MORNING_OPTIONS} value={morning} onValueChange={setMorning} /></div>
          <Button variant="secondary" loading={morningBusy} onClick={() => void sendMorning()}>Mandarme el resumen</Button>
        </div>
        {morningDone && <p className="text-(length:--text-sm) text-(--text-secondary)">{morningDone}</p>}
      </div>
      <Alert tone="danger" title="No se mandó" open={!!error}>{error}</Alert>
    </section>
  )
}
