import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'

/**
 * Lista agrupada al estilo de la app (Configuraciones): una superficie gris
 * con filas separadas por una línea fina. Para listas largas o tablas, la
 * misma superficie con `ListGroup` y filas propias.
 */
export function ListGroup({ title, aside, children, className }: { title?: ReactNode; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`flex min-w-0 flex-col gap-3 ${className ?? ''}`}>
      {(title || aside) && (
        <div className="flex items-baseline justify-between gap-3 px-1">
          {title && <h2 className="text-(length:--text-base) font-semibold">{title}</h2>}
          {aside && <div className="text-(length:--text-sm) text-(--text-muted)">{aside}</div>}
        </div>
      )}
      <div className="overflow-hidden rounded-(--radius-surface) bg-(--surface) shadow-(--shadow-raised)">
        <ul className="flex flex-col divide-y divide-(--border-subtle)">{children}</ul>
      </div>
    </section>
  )
}

/** Una fila de `ListGroup`. Con `link`, toda la fila se toca (el elemento que se pasa la envuelve). */
export function ListRow({ icon, title, description, trailing, link: Wrapper }: {
  icon?: ReactNode
  title: ReactNode
  description?: ReactNode
  trailing?: ReactNode
  link?: (props: { className: string; children: ReactNode }) => ReactNode
}) {
  const body = (
    <>
      {icon && <span className="grid size-8 shrink-0 place-items-center rounded-[10px] bg-(--surface-muted) text-(--text-secondary) [&_svg]:size-4">{icon}</span>}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-medium">{title}</span>
        {description && <span className="truncate text-(length:--text-sm) text-(--text-muted)">{description}</span>}
      </span>
      {trailing}
      {Wrapper && <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-(--text-muted) transition-transform duration-(--duration-fast) group-hover:translate-x-0.5 motion-reduce:transition-none" />}
    </>
  )
  const className = 'group flex min-h-14 items-center gap-3 px-4 py-2.5'
  return (
    <li>
      {Wrapper
        ? Wrapper({ className: `${className} transition-colors duration-(--duration-fast) hover:bg-(--row-hover) focus-visible:[--focus-outline-offset:-2px]`, children: body })
        : <div className={className}>{body}</div>}
    </li>
  )
}
