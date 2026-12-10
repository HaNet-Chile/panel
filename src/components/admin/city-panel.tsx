import { useState } from 'react'
import { Alert } from '@/components/arc/alert/alert'
import { Button } from '@/components/arc/button/button'
import { Select } from '@/components/arc/select/select'
import { CITIES } from '@/lib/cities'
import { describeError } from '@/lib/errors'
import { setInstitutionCity, type AdminInstitution } from '@/lib/hnt-admin'
import { updateInstitution } from '@/lib/use-institutions'

const CITY_OPTIONS = [...CITIES]
  .sort((a, b) => a.name.localeCompare(b.name, 'es'))
  .map(city => ({ value: city.id, label: city.name }))

/** La ciudad de la institución (setInstitutionCity, solo HNT), para el clima del resumen del día. */
export function CityPanel({ institution }: { institution: AdminInstitution }) {
  const [cityId, setCityId] = useState(institution.cityId ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const changed = cityId !== (institution.cityId ?? '')

  async function save() {
    setBusy(true)
    setError(null)
    setDone(false)
    try {
      updateInstitution(institution.id, { cityId: await setInstitutionCity(institution.id, cityId || null) })
      setDone(true)
    } catch (failure) {
      setError(describeError(failure, 'No pudimos guardar la ciudad.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="flex flex-col gap-5 rounded-(--radius-surface) bg-(--surface) p-6 shadow-(--shadow-raised)">
      <div className="flex flex-col gap-1">
        <h2 className="text-(length:--text-lg) font-semibold">Ciudad</h2>
        <p className="max-w-2xl text-(--text-secondary)">El resumen del día trae el clima de esta ciudad. Si la institución está en una ciudad que no aparece, elige la más cercana.</p>
      </div>
      <div className="max-w-sm">
        <Select label="Ciudad" placeholder="Elige la ciudad" options={CITY_OPTIONS} value={cityId} onValueChange={setCityId} disabled={busy} />
      </div>
      <Alert tone="danger" title="No se guardó la ciudad" open={!!error}>{error}</Alert>
      <Alert tone="success" title="Listo. Cambiamos la ciudad." open={done && !changed} />
      <Button className="self-start" loading={busy} disabled={!changed || !cityId} onClick={() => void save()}>Guardar ciudad</Button>
    </section>
  )
}
