import { Link } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'

type Back = { to: string; label: string; params?: Record<string, string> }

/**
 * El encabezado de cada página del panel: volver (opcional), título en
 * Google Sans Flex, una línea de contexto y las acciones a la derecha.
 */
export function PageHeader({ title, description, back, leading, actions, eyebrow }: {
  title: ReactNode
  description?: ReactNode
  back?: Back
  /** Algo antes del título, como el escudo de la institución. */
  leading?: ReactNode
  actions?: ReactNode
  /** Una línea chica sobre el título (la fecha en el Inicio). */
  eyebrow?: ReactNode
}) {
  return (
    <header className="flex flex-col gap-4">
      {back && <BackLink {...back} />}
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="flex min-w-0 items-center gap-4">
          {leading}
          <div className="flex min-w-0 flex-col gap-1">
            {eyebrow && <p className="text-(length:--text-sm) text-(--text-muted)">{eyebrow}</p>}
            <h1 className="font-heading text-(length:--text-3xl) leading-(--leading-display) font-semibold tracking-(--tracking-display) text-balance">{title}</h1>
            {description && <p className="max-w-[65ch] text-(--text-secondary)">{description}</p>}
          </div>
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  )
}

export function BackLink({ to, label, params }: Back) {
  return (
    <Link
      to={to}
      params={params as never}
      className="-ml-2 inline-flex h-8 w-fit items-center gap-1.5 rounded-full px-2 text-(length:--text-sm) text-(--text-muted) transition-colors duration-(--duration-fast) hover:bg-(--row-hover) hover:text-(--foreground)"
    >
      <ArrowLeft aria-hidden="true" className="size-4" />
      {label}
    </Link>
  )
}
