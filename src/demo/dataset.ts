// Solo en la demo (`npm run build:demo` o `VITE_DEMO=1 npm run dev`): qué
// datos usa el backend falso. `?data=worst` llena el panel con el peor caso
// realista (nombres al límite que acepta el backend, correos largos, una
// institución de 2 letras, conteos de 1 y 0) para ver qué se rompe;
// `?data=empty` lo deja sin nada. Nunca llega al build normal.
export type DemoDataset = 'demo' | 'worst' | 'empty'

export const DEMO_DATASETS: { value: DemoDataset; label: string }[] = [
  { value: 'demo', label: 'Demo' },
  { value: 'worst', label: 'Peor caso' },
  { value: 'empty', label: 'Vacío' },
]

export function demoDataset(): DemoDataset {
  const value = new URLSearchParams(window.location.search).get('data')
  return value === 'worst' || value === 'empty' ? value : 'demo'
}

export function setDemoDataset(value: DemoDataset) {
  const url = new URL(window.location.href)
  if (value === 'demo') url.searchParams.delete('data')
  else url.searchParams.set('data', value)
  window.location.replace(url.toString())
}
