import { createFileRoute, Link, Outlet, redirect } from '@tanstack/react-router'
import { useState } from 'react'
import { Lock, LogOut } from 'lucide-react'
import { Avatar } from '@/components/arc/avatar/avatar'
import { Button } from '@/components/arc/button/button'
import { EmptyState } from '@/components/arc/empty-state/empty-state'
import { HanetLogo } from '@/components/brand/logo'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from '@/components/ui/sidebar'
import { ROLE_LABEL, useAuth } from '@/lib/auth'
import { navFor } from '@/lib/nav'
import { Alert } from '@/components/arc/alert/alert'
import { PausedActions, PausedPage } from '@/components/system/paused-page'
import { closureAsStatus, passesInstitutionClosure, useAppStatus } from '@/lib/app-status'

export const Route = createFileRoute('/_panel')({
  beforeLoad: ({ context }) => {
    // Sin el segundo paso, /login lo pide (las funciones de Administración también lo exigen).
    if (!context.auth.user || context.auth.secondStep === 'needed') throw redirect({ to: '/login' })
  },
  component: PanelLayout,
})

function PanelLayout() {
  const { user, role, courseId, logout, panel } = useAuth()
  const { status, refresh } = useAppStatus(role === 'HNT' ? null : panel?.institution?.id)
  const [retrying, setRetrying] = useState(false)

  if (!role) {
    return (
      <main className="flex min-h-svh items-center justify-center px-4">
        <EmptyState
          icon={<Lock />}
          title="Tu cuenta no tiene acceso al panel"
          description={`${user?.email ?? 'Esta cuenta'} no tiene un rol de docente, directiva o equipo HaNet. El equipo HaNet asigna los roles desde el Panel HNT.`}
          action={
            <Button variant="secondary" onClick={logout}>
              Cerrar sesión
            </Button>
          }
        />
      </main>
    )
  }

  // HaNet cerrado al público (página Estado): solo el equipo HaNet sigue
  // entrando. Cerrado en el liceo: también su Administración (y sus docentes, si el cierre lo dice).
  const closedHere = status?.institution?.closed && !passesInstitutionClosure(role, status.institution) ? status.institution : null
  if (status && ((!status.open && role !== 'HNT') || closedHere)) {
    return (
      <main className="bg-(--background)">
        <PausedPage
          status={!status.open ? status : closureAsStatus(closedHere!)}
          actions={
            <PausedActions
              left={{
                label: retrying ? 'Probando…' : 'Reintentar',
                disabled: retrying,
                onClick: () => {
                  setRetrying(true)
                  void refresh().finally(() => setRetrying(false))
                },
              }}
              right={{ label: 'Cerrar sesión', onClick: () => void logout() }}
            />
          }
        />
      </main>
    )
  }

  const name = user?.displayName || user?.email || 'HaNet'

  return (
    <SidebarProvider>
      <Sidebar className="border-r-0">
        <SidebarHeader className="px-5 pt-6 pb-4">
          <Link to="/" aria-label="Inicio del panel" className="w-fit rounded-(--radius-control)">
            <HanetLogo />
          </Link>
        </SidebarHeader>
        <SidebarContent className="gap-0 px-1">
          {navFor(role, courseId).map(group => (
            <SidebarGroup key={group.label ?? 'inicio'} className="py-1.5">
              {group.label && (
                <SidebarGroupLabel className="h-7 px-3 text-(length:--text-xs) font-medium text-(--text-muted)">{group.label}</SidebarGroupLabel>
              )}
              <SidebarMenu className="gap-0.5">
                {group.items.map(item => (
                  <SidebarMenuItem key={item.to}>
                    <SidebarMenuButton
                      className="h-9 rounded-full px-3 text-(length:--text-sm) text-(--text-secondary) transition-colors duration-(--duration-fast) hover:text-(--foreground) data-[status=active]:bg-(--selected) data-[status=active]:font-medium data-[status=active]:text-(--selected-foreground) [&_svg]:text-(--text-muted) data-[status=active]:[&_svg]:text-(--selected-foreground)"
                      render={<Link to={item.to} activeOptions={{ exact: item.to === '/' }} />}
                    >
                      <item.icon />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroup>
          ))}
        </SidebarContent>
        <SidebarFooter className="p-3">
          <div className="flex items-center gap-3 rounded-(--radius-panel) bg-(--surface) py-2.5 pr-2 pl-3">
            <Avatar name={name} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-(length:--text-sm) font-medium">{user?.displayName || user?.email}</p>
              <p className="truncate text-(length:--text-xs) text-(--text-muted)">{ROLE_LABEL[role]}{panel?.institution ? ` · ${panel.institution.name}` : ''}</p>
            </div>
            <button
              type="button"
              onClick={logout}
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
              className="grid size-8 shrink-0 place-items-center rounded-full text-(--text-muted) transition-colors duration-(--duration-fast) hover:bg-(--row-hover) hover:text-(--foreground)"
            >
              <LogOut aria-hidden="true" className="size-4" />
            </button>
          </div>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset className="hn-atmosphere min-w-0">
        <header className="sticky top-0 z-10 flex h-14 items-center gap-3 border-b border-(--border-subtle) bg-(--background)/85 px-4 backdrop-blur-xl md:hidden">
          <SidebarTrigger aria-label="Abrir menú" className="-ml-1.5" />
          <Link to="/" aria-label="Inicio del panel"><HanetLogo /></Link>
        </header>
        <div className="mx-auto w-full max-w-6xl px-4 pt-6 pb-16 md:px-12 md:pt-10">
          {status && !status.open && (
            <Alert tone="warning" title="HaNet está cerrado al público" className="mb-6">
              Tú entras por ser del equipo HaNet. <Link to="/estado" className="underline">Abrir o cambiar el aviso</Link>
            </Alert>
          )}
          <Outlet />
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
