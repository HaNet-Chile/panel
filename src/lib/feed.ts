import { ref, uploadBytes } from 'firebase/storage'
import { call } from '@/lib/callable'
import { auth, storage } from '@/lib/firebase'

// Feed y Comunidad (hanetcl functions/feed.js): publicaciones de Espacios
// (Comunidad, CEE, Directiva del curso, HaNet), nunca de una persona. Las
// votaciones se siguen creando en la app.

export type FeedSpace = { key: string; name: string; initials: string; official: boolean; kind: string; imageUrl: string | null }
export type FeedAudience = { kind: 'all' } | { kind: 'jornada'; jornada: 'manana' | 'tarde' } | { kind: 'courses'; courseIds: string[] }

export type FeedPost = {
  id: string
  space: FeedSpace
  body: string
  images: string[]
  tags: string[]
  pinned: boolean
  audience: FeedAudience
  createdAt: number | null
  edited: boolean
  reactions: { emoji: string; count: number; mine: boolean }[]
  event: { id: string; title?: string; missing?: boolean } | null
  poll: { options: { id: string; text: string; count?: number }[]; total?: number } | null
  canEdit: boolean
  canPin: boolean
}

export type FeedList = {
  posts: FeedPost[]
  spaces: FeedSpace[]
  publishAs: FeedSpace[]
  tags: string[]
  institutionName: string
}

export type FeedPostInput = {
  id?: string
  space?: string
  body: string
  tags: string[]
  audience: FeedAudience
  keepImages: string[]
  uploadPaths: string[]
  pinned?: boolean
  notify?: boolean
}

export const FEED_MAX_BODY = 2000
export const FEED_MAX_IMAGES = 6
export const FEED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']

/** El key de un Espacio ("course:Segundo Medio K") como lo pide el backend ("course"). */
export const spaceId = (key: string) => key.split(':')[0]

export const listFeed = () => call<Record<string, never>, FeedList>('listFeed')({})
export const saveFeedPost = (input: FeedPostInput) => call<FeedPostInput, { id: string }>('saveFeedPost')(input)
export const deleteFeedPost = (id: string) => call<{ id: string }, { ok: boolean }>('deleteFeedPost')({ id })
export const setFeedPostPinned = (id: string, pinned: boolean) => call<{ id: string; pinned: boolean }, { pinned: boolean }>('setFeedPostPinned')({ id, pinned })
export const setFeedSpaceImage = (space: string, input: { uploadPath?: string; remove?: boolean }) =>
  call<{ space: string; uploadPath?: string; remove?: boolean }, { imageUrl: string | null }>('setFeedSpaceImage')({ space, ...input })

/** Sube una imagen a feed-uploads/{uid}/; saveFeedPost o setFeedSpaceImage la mueven después. */
export async function stageFeedImage(file: File) {
  if (!FEED_IMAGE_TYPES.includes(file.type)) throw new Error('Las imágenes tienen que ser JPG, PNG o WebP.')
  if (file.size > 5 * 1024 * 1024) throw new Error('Cada imagen puede pesar hasta 5 MB.')
  const uid = auth.currentUser?.uid
  if (!uid) throw new Error('Inicia sesión para subir imágenes.')
  const uploadPath = `feed-uploads/${uid}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  await uploadBytes(ref(storage, uploadPath), file, { contentType: file.type })
  return uploadPath
}
