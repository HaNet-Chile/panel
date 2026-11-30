// Solo en la demo: cambia entre los datos de siempre, el peor caso y vacío
// (dataset.ts). Es herramienta, no diseño: gris, abajo al centro.
import { DEMO_DATASETS, demoDataset, setDemoDataset } from './dataset'

export default function DemoDataToggle() {
  const current = demoDataset()
  return (
    <div
      role="radiogroup"
      aria-label="Datos de la demo"
      style={{ position: 'fixed', left: '50%', bottom: 'calc(12px + env(safe-area-inset-bottom, 0px))', transform: 'translateX(-50%)', zIndex: 100, display: 'flex', gap: 2, padding: 3, borderRadius: 999, background: '#3c3b3e', font: '500 13px system-ui, sans-serif', boxShadow: '0 4px 16px rgba(0,0,0,.4)' }}
    >
      {DEMO_DATASETS.map(option => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={current === option.value}
          onClick={() => setDemoDataset(option.value)}
          style={{ border: 0, borderRadius: 999, padding: '6px 12px', whiteSpace: 'nowrap', cursor: 'pointer', background: current === option.value ? '#c7c6cf' : 'transparent', color: current === option.value ? '#282829' : '#dddde2' }}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
