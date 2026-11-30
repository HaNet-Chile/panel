import { createHashHistory, createRouter, RouterProvider } from '@tanstack/react-router'
import { lazy, StrictMode, Suspense, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AuthProvider, useAuth } from '@/lib/auth'
import { DEMO } from '@/lib/demo'
import { routeTree } from './routeTree.gen'
import './index.css'

// El panel es solo modo oscuro. Se fija acá también por si el HTML que lo
// envuelve no conserva los atributos de <html> (por ejemplo, en la demo).
document.documentElement.dataset.theme = 'dark'
document.documentElement.classList.add('dark')

// La demo vive dentro de una página ajena, así que navega con el hash.
const router = createRouter({ routeTree, context: { auth: undefined! }, history: DEMO ? createHashHistory() : undefined })

// Solo en la demo: el selector Demo / Peor caso / Vacío (src/demo/dataset.ts).
// Comparación literal para que el build normal lo deje fuera.
const DemoDataToggle = import.meta.env.VITE_DEMO === '1' ? lazy(() => import('@/demo/data-toggle')) : null

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

function App() {
  const auth = useAuth()
  // Re-evaluar los guards de rutas cuando cambia la sesión o el rol.
  useEffect(() => {
    if (auth.ready) router.invalidate()
  }, [auth.ready, auth.user, auth.role, auth.secondStep])
  if (!auth.ready) return null
  return <RouterProvider router={router} context={{ auth }} />
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <TooltipProvider>
        <App />
        {DemoDataToggle && <Suspense fallback={null}><DemoDataToggle /></Suspense>}
      </TooltipProvider>
    </AuthProvider>
  </StrictMode>,
)
