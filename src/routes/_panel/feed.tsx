import { createFileRoute, redirect } from '@tanstack/react-router'
import { ImagePlus, Pin, Plus, X } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { Alert } from '@/components/arc/alert/alert'
import { Avatar } from '@/components/arc/avatar/avatar'
import { Badge } from '@/components/arc/badge/badge'
import { Button } from '@/components/arc/button/button'
import { Dialog, DialogContent } from '@/components/arc/dialog/dialog'
import { EmptyState } from '@/components/arc/empty-state/empty-state'
import { Select } from '@/components/arc/select/select'
import { Skeleton } from '@/components/arc/skeleton/skeleton'
import { Textarea } from '@/components/arc/textarea/textarea'
import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { PageHeader } from '@/components/common/page-header'
import { Switch } from '@/components/common/switch'
import { useAuth } from '@/lib/auth'
import { describeError } from '@/lib/errors'
import {
  deleteFeedPost, FEED_IMAGE_TYPES, FEED_MAX_BODY, FEED_MAX_IMAGES, listFeed, saveFeedPost, setFeedPostPinned, setFeedSpaceImage, spaceId, stageFeedImage,
  type FeedAudience, type FeedList, type FeedPost, type FeedSpace,
} from '@/lib/feed'
import { listMembers } from '@/lib/hnt-admin'
import { useLoad } from '@/lib/use-load'

export const Route = createFileRoute('/_panel/feed')({
  beforeLoad: ({ context }) => {
    if (!['Directiva', 'CEE', 'Admin', 'HNT'].includes(context.auth.role ?? '')) throw redirect({ to: '/' })
  },
  component: FeedPage,
})

function dateText(ms: number | null) {
  return ms ? new Date(ms).toLocaleString('es-CL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''
}

function audienceText(audience: FeedAudience) {
  if (audience.kind === 'jornada') return audience.jornada === 'manana' ? 'Jornada mañana' : 'Jornada tarde'
  if (audience.kind === 'courses') return audience.courseIds.join(', ')
  return null
}

/**
 * El Feed de la institución en el panel (listFeed, saveFeedPost,
 * deleteFeedPost, setFeedPostPinned, setFeedSpaceImage): publicar, editar,
 * fijar y borrar, y la imagen de cada Espacio. Las votaciones se crean en la app.
 */
function FeedPage() {
  const { data, setData, error, retry, refresh } = useLoad(listFeed, [], 'No pudimos cargar el Feed.')
  const [editing, setEditing] = useState<FeedPost | 'new' | null>(null)
  const [removing, setRemoving] = useState<FeedPost | null>(null)
  const [pinError, setPinError] = useState<string | null>(null)

  async function togglePin(post: FeedPost) {
    setPinError(null)
    try {
      const { pinned } = await setFeedPostPinned(post.id, !post.pinned)
      setData(value => (value ? { ...value, posts: value.posts.map(item => (item.id === post.id ? { ...item, pinned } : item)) } : value))
    } catch (failure) {
      setPinError(describeError(failure, 'No pudimos fijar la publicación.'))
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Feed"
        description="Publicaciones de los Espacios de tu institución. Salen a nombre del Espacio, nunca de una persona."
        actions={data && data.publishAs.length > 0 ? <Button onClick={() => setEditing('new')}><Plus aria-hidden="true" className="size-4" />Nueva publicación</Button> : undefined}
      />
      {error && <Alert tone="danger" title="No pudimos cargar el Feed">{error} <button type="button" className="font-medium underline underline-offset-2" onClick={retry}>Reintentar</button></Alert>}
      {!data && !error && <Skeleton label="Cargando Feed" lines={6} />}
      {data && (
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <section className="flex min-w-0 flex-col gap-4">
            <Alert tone="danger" title="No se fijó" open={!!pinError}>{pinError}</Alert>
            {data.posts.length === 0 && <EmptyState icon={<Plus />} title="Todavía no hay publicaciones" description="Lo que publiques aquí lo ven en el Feed de la app." />}
            {data.posts.map(post => (
              <article key={post.id} className="flex flex-col gap-3 rounded-(--radius-surface) bg-(--surface) p-5 shadow-(--shadow-raised)">
                <header className="flex items-center gap-3">
                  <SpaceMark space={post.space} />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-medium">{post.space.name}</span>
                    <span className="text-(length:--text-sm) text-(--text-muted)">{[dateText(post.createdAt), post.edited ? 'editada' : null, audienceText(post.audience)].filter(Boolean).join(' · ')}</span>
                  </div>
                  {post.pinned && <Badge size="sm" icon={<Pin className="size-3" />}>Fijada</Badge>}
                </header>
                {post.body && <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{post.body}</p>}
                {post.images.length > 0 && (
                  <div className="grid grid-cols-3 gap-2">{post.images.map(url => <img key={url} src={url} alt="" className="aspect-square w-full rounded-[12px] object-cover" />)}</div>
                )}
                {post.poll && <p className="text-(length:--text-sm) text-(--text-secondary)">Votación: {post.poll.options.map(option => option.text).join(' · ')}{post.poll.total != null ? ` (${post.poll.total} votos)` : ''}</p>}
                {post.event && <p className="text-(length:--text-sm) text-(--text-secondary)">Evento: {post.event.title ?? 'ya no está disponible'}</p>}
                <footer className="flex flex-wrap items-center gap-2">
                  {post.tags.map(tag => <Badge key={tag} size="sm">#{tag}</Badge>)}
                  {post.reactions.length > 0 && <span className="text-(length:--text-sm) text-(--text-muted)">{post.reactions.map(item => `${item.emoji} ${item.count}`).join('  ')}</span>}
                  <span className="ml-auto flex gap-1">
                    {post.canPin && <Button size="sm" variant="ghost" onClick={() => void togglePin(post)}>{post.pinned ? 'Desfijar' : 'Fijar'}</Button>}
                    {post.canEdit && !post.poll && <Button size="sm" variant="ghost" onClick={() => setEditing(post)}>Editar</Button>}
                    {post.canEdit && <Button size="sm" variant="ghost" onClick={() => setRemoving(post)}>Borrar</Button>}
                  </span>
                </footer>
              </article>
            ))}
          </section>
          <SpacesPanel feed={data} onChanged={refresh} />
        </div>
      )}
      {data && editing && (
        <PostDialog feed={data} post={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={refresh} />
      )}
      <ConfirmDialog
        open={!!removing}
        onOpenChange={open => { if (!open) setRemoving(null) }}
        title="¿Borrar esta publicación?"
        description="Desaparece del Feed de todos, con sus imágenes y reacciones."
        confirmLabel="Borrar publicación"
        failure="No pudimos borrar la publicación."
        onConfirm={async () => {
          if (!removing) return
          await deleteFeedPost(removing.id)
          setData(value => (value ? { ...value, posts: value.posts.filter(item => item.id !== removing.id) } : value))
        }}
      />
    </div>
  )
}

function SpaceMark({ space, size = 'md' }: { space: FeedSpace; size?: 'md' | 'lg' }) {
  const box = size === 'lg' ? 'size-14' : 'size-10'
  return space.imageUrl
    ? <img src={space.imageUrl} alt="" className={`${box} shrink-0 rounded-full object-cover`} />
    : <Avatar name={space.initials} size={size === 'lg' ? 'lg' : 'md'} className="shrink-0" />
}

/** La imagen de cada Espacio donde esta cuenta publica (en vez de sus iniciales). */
function SpacesPanel({ feed, onChanged }: { feed: FeedList; onChanged: () => void }) {
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const target = useRef<string | null>(null)
  if (feed.publishAs.length === 0) return null

  async function change(space: string, file: File | null) {
    setBusy(space)
    setError(null)
    try {
      if (file) await setFeedSpaceImage(space, { uploadPath: await stageFeedImage(file) })
      else await setFeedSpaceImage(space, { remove: true })
      onChanged()
    } catch (failure) {
      setError(describeError(failure, 'No pudimos cambiar la imagen.'))
    } finally {
      setBusy(null)
    }
  }

  return (
    <aside className="flex flex-col gap-4 rounded-(--radius-surface) bg-(--surface) p-5 shadow-(--shadow-raised)">
      <h2 className="font-semibold">Tus Espacios</h2>
      <p className="text-(length:--text-sm) text-(--text-secondary)">La imagen de cada Espacio se ve en el Feed en vez de sus iniciales.</p>
      <input ref={input} type="file" accept={FEED_IMAGE_TYPES.join(',')} className="sr-only" tabIndex={-1} aria-hidden="true"
        onChange={event => { const file = event.target.files?.[0]; event.target.value = ''; if (file && target.current) void change(target.current, file) }} />
      <ul className="flex flex-col gap-4">
        {feed.publishAs.map(space => {
          const id = spaceId(space.key)
          return (
            <li key={space.key} className="flex items-center gap-3">
              <SpaceMark space={space} size="lg" />
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <span className="truncate font-medium">{space.name}</span>
                <span className="flex flex-wrap gap-1">
                  <Button size="sm" variant="secondary" loading={busy === id} onClick={() => { target.current = id; input.current?.click() }}>{space.imageUrl ? 'Cambiar' : 'Poner imagen'}</Button>
                  {space.imageUrl && <Button size="sm" variant="ghost" disabled={busy === id} onClick={() => void change(id, null)}>Quitar</Button>}
                </span>
              </div>
            </li>
          )
        })}
      </ul>
      <Alert tone="danger" title="No se cambió" open={!!error}>{error}</Alert>
    </aside>
  )
}

function PostDialog({ feed, post, onClose, onSaved }: { feed: FeedList; post: FeedPost | null; onClose: () => void; onSaved: () => void }) {
  const { role, panel } = useAuth()
  const [space, setSpace] = useState(post ? spaceId(post.space.key) : spaceId(feed.publishAs[0]?.key ?? 'school'))
  const [body, setBody] = useState(post?.body ?? '')
  const [tags, setTags] = useState<string[]>(post?.tags ?? [])
  const [audienceKind, setAudienceKind] = useState<FeedAudience['kind']>(post?.audience.kind ?? 'all')
  const [jornada, setJornada] = useState<'manana' | 'tarde'>(post?.audience.kind === 'jornada' ? post.audience.jornada : 'manana')
  const [courseIds, setCourseIds] = useState<string[]>(post?.audience.kind === 'courses' ? post.audience.courseIds : [])
  const [keep, setKeep] = useState<string[]>(post?.images ?? [])
  const [files, setFiles] = useState<{ file: File; preview: string }[]>([])
  const [pinned, setPinned] = useState(post?.pinned ?? false)
  const [notify, setNotify] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const picker = useRef<HTMLInputElement>(null)
  const institutionId = panel?.institution?.id ?? null
  const courses = useLoad(() => (space === 'school' && institutionId ? listMembers(institutionId).then(result => [...new Set(result.members.map(member => member.curso))].filter(course => course && course !== 'Docente').sort((a, b) => a.localeCompare(b, 'es'))) : Promise.resolve([] as string[])), [space, institutionId], '')
  const canPin = role === 'HNT' || (role === 'Admin' && space !== 'hanet')
  const images = keep.length + files.length
  const audience: FeedAudience = audienceKind === 'jornada' ? { kind: 'jornada', jornada } : audienceKind === 'courses' ? { kind: 'courses', courseIds } : { kind: 'all' }
  const ready = (body.trim() || images > 0) && body.length <= FEED_MAX_BODY && (audienceKind !== 'courses' || courseIds.length > 0)
  const spaceOptions = useMemo(() => feed.publishAs.map(item => ({ value: spaceId(item.key), label: item.name })), [feed.publishAs])

  function addFiles(list: FileList | null) {
    const picked = [...(list ?? [])].filter(file => FEED_IMAGE_TYPES.includes(file.type)).slice(0, FEED_MAX_IMAGES - images)
    setFiles(current => [...current, ...picked.map(file => ({ file, preview: URL.createObjectURL(file) }))])
  }

  async function save() {
    setBusy(true)
    setError(null)
    try {
      const uploadPaths = []
      for (const item of files) uploadPaths.push(await stageFeedImage(item.file))
      await saveFeedPost({
        ...(post ? { id: post.id } : { space, notify }),
        body: body.trim(), tags, audience: space === 'school' ? audience : { kind: 'all' }, keepImages: keep, uploadPaths,
        ...(canPin ? { pinned } : {}),
      })
      onSaved()
      onClose()
    } catch (failure) {
      setError(describeError(failure, 'No pudimos publicar.'))
      setBusy(false)
    }
  }

  return (
    <Dialog open onOpenChange={open => { if (!open && !busy) onClose() }}>
      <DialogContent title={post ? 'Editar publicación' : 'Nueva publicación'} description={post ? post.space.name : 'Sale a nombre del Espacio que elijas.'}>
        <div className="flex flex-col gap-4">
          {!post && spaceOptions.length > 1 && <Select label="Publicar como" value={space} onValueChange={setSpace} options={spaceOptions} />}
          <Textarea label="Texto" rows={6} value={body} maxLength={FEED_MAX_BODY} onChange={event => setBody(event.target.value)}
            description={`Acepta Markdown (**negrita**, listas, links). ${body.length} de ${FEED_MAX_BODY}.`} />
          {space === 'school' && (
            <Select label="Para quién" value={audienceKind} onValueChange={value => setAudienceKind(value as FeedAudience['kind'])}
              options={[{ value: 'all', label: 'Toda la institución' }, { value: 'jornada', label: 'Una jornada' }, { value: 'courses', label: 'Algunos cursos' }]} />
          )}
          {space === 'school' && audienceKind === 'jornada' && (
            <Select label="Jornada" value={jornada} onValueChange={value => setJornada(value as 'manana' | 'tarde')} options={[{ value: 'manana', label: 'Mañana' }, { value: 'tarde', label: 'Tarde' }]} />
          )}
          {space === 'school' && audienceKind === 'courses' && (
            <div className="flex flex-wrap gap-2">
              {(courses.data ?? []).map(course => {
                const on = courseIds.includes(course)
                return <button key={course} type="button" aria-pressed={on} onClick={() => setCourseIds(list => (on ? list.filter(item => item !== course) : [...list, course]))}
                  className="h-8 rounded-full bg-(--surface-muted) px-3.5 text-(length:--text-sm) aria-pressed:bg-(--selected) aria-pressed:text-(--selected-foreground)">{course}</button>
              })}
            </div>
          )}
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-(length:--text-sm) font-medium">Etiquetas (hasta 3)</legend>
            <div className="flex flex-wrap gap-2">
              {feed.tags.map(tag => {
                const on = tags.includes(tag)
                return <button key={tag} type="button" aria-pressed={on} disabled={!on && tags.length >= 3} onClick={() => setTags(list => (on ? list.filter(item => item !== tag) : [...list, tag]))}
                  className="h-8 rounded-full bg-(--surface-muted) px-3.5 text-(length:--text-sm) disabled:opacity-50 aria-pressed:bg-(--selected) aria-pressed:text-(--selected-foreground)">#{tag}</button>
              })}
            </div>
          </fieldset>
          <div className="flex flex-col gap-2">
            <span className="text-(length:--text-sm) font-medium">Imágenes ({images} de {FEED_MAX_IMAGES})</span>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {keep.map(url => <Thumb key={url} src={url} onRemove={() => setKeep(list => list.filter(item => item !== url))} />)}
              {files.map(item => <Thumb key={item.preview} src={item.preview} onRemove={() => setFiles(list => list.filter(entry => entry !== item))} />)}
              {images < FEED_MAX_IMAGES && (
                <button type="button" onClick={() => picker.current?.click()} aria-label="Agregar imagen"
                  className="grid aspect-square place-items-center rounded-[12px] bg-(--surface-muted) text-(--text-secondary) hover:bg-(--row-hover)"><ImagePlus className="size-5" /></button>
              )}
            </div>
            <input ref={picker} type="file" multiple accept={FEED_IMAGE_TYPES.join(',')} className="sr-only" tabIndex={-1} aria-hidden="true" onChange={event => { addFiles(event.target.files); event.target.value = '' }} />
          </div>
          {canPin && (
            <label className="flex items-center gap-3"><Switch label="Fijar arriba" checked={pinned} onChange={setPinned} /><span>Fijar arriba</span></label>
          )}
          {!post && (
            <label className="flex items-center gap-3"><Switch label="Enviar como notificación" checked={notify} onChange={setNotify} /><span>Enviar como notificación a quienes la ven</span></label>
          )}
          <Alert tone="danger" title="No se publicó" open={!!error}>{error}</Alert>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" disabled={busy} onClick={onClose}>Cancelar</Button>
            <Button loading={busy} disabled={!ready} onClick={() => void save()}>{post ? 'Guardar' : 'Publicar'}</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function Thumb({ src, onRemove }: { src: string; onRemove: () => void }) {
  return (
    <div className="relative">
      <img src={src} alt="" className="aspect-square w-full rounded-[12px] object-cover" />
      <button type="button" aria-label="Quitar imagen" onClick={onRemove} className="absolute top-1 right-1 grid size-6 place-items-center rounded-full bg-(--background) text-(--foreground)"><X className="size-3.5" /></button>
    </div>
  )
}
