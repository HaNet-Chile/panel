import { Link, type LinkProps } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'

export function BackLink({ children, ...props }: LinkProps & { children: ReactNode }) {
  return (
    <Link
      {...props}
      className="-ml-2 inline-flex h-8 w-fit items-center gap-1.5 rounded-full px-2 text-(length:--text-sm) text-(--text-muted) transition-colors duration-(--duration-fast) hover:bg-(--row-hover) hover:text-(--foreground)"
    >
      <ArrowLeft aria-hidden="true" className="size-4" />
      {children}
    </Link>
  )
}
