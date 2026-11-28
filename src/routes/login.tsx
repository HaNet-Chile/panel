import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { useEffect, useState, type FormEvent } from 'react'
import { Alert } from '@/components/arc/alert/alert'
import { Button } from '@/components/arc/button/button'
import { Input } from '@/components/arc/input/input'
import { PasswordField } from '@/components/arc/password-field/password-field'
import { SecondStep } from '@/components/auth/second-step'
import { HanetLogo } from '@/components/brand/logo'
import { PANEL_ROLES, useAuth } from '@/lib/auth'

export const Route = createFileRoute('/login')({
  beforeLoad: ({ context }) => {
    // Con la contraseña lista pero sin el código, esta misma página pide el segundo paso.
    if (context.auth.user && context.auth.secondStep !== 'needed') throw redirect({ to: '/' })
  },
  component: LoginPage,
})

function LoginPage() {
  const navigate = useNavigate()
  const { user, secondStep, login, loginAs } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (user && secondStep !== 'needed') navigate({ to: '/' })
  }, [user, secondStep, navigate])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      await login(email.trim(), password)
    } catch {
      setError('El correo o la contraseña no coinciden. Revísalos e inténtalo de nuevo.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="flex min-h-svh items-center justify-center px-4 py-10">
      <section className="flex w-full max-w-sm flex-col gap-6 rounded-(--radius-surface) bg-(--surface) p-8 shadow-(--shadow-raised)">
        {user && secondStep === 'needed' ? <><HanetLogo /><SecondStep /></> : <>
        <div className="flex flex-col gap-3">
          <HanetLogo />
          <h1 className="font-heading text-(length:--text-2xl) leading-tight font-semibold tracking-(--tracking-display)">Entra al panel</h1>
          <p className="text-(--text-secondary)">Usa tu HaNet ID. Después te pediremos un código para confirmar que eres tú.</p>
        </div>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          <Input label="Correo" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <PasswordField
            label="Contraseña"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            messages={{ showPassword: 'Mostrar contraseña', hidePassword: 'Ocultar contraseña' }}
          />
          <Alert tone="danger" title="No pudimos iniciar tu sesión" open={!!error}>
            {error}
          </Alert>
          <Button type="submit" size="lg" loading={loading}>
            Entrar
          </Button>
        </form>
        {loginAs && (
          <div className="flex flex-col gap-3 border-t border-(--border-subtle) pt-5">
            <p className="text-(length:--text-sm) text-(--text-secondary)">Demo: entra con un rol, sin cuenta.</p>
            <div className="flex flex-wrap gap-2">
              {PANEL_ROLES.map(role => (
                <Button key={role} variant="secondary" size="sm" onClick={() => loginAs(role)}>
                  {role}
                </Button>
              ))}
            </div>
          </div>
        )}
        </>}
      </section>
    </main>
  )
}
