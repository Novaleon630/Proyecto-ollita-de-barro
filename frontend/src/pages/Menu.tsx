import { useState } from 'react'
import { Soup, UtensilsCrossed } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import PlatoCard from '../components/PlatoCard'
import { ALMUERZO_INCLUYE } from '../data/platos'
import { usePlatos } from '../hooks/usePlatos'
import type { CategoriaPlato } from '../types'

const PESTANAS: {
  id: CategoriaPlato
  titulo: string
  subtitulo: string
  icono: LucideIcon
}[] = [
  { id: 'almuerzo', titulo: 'Almuerzos', subtitulo: 'Lunes a viernes', icono: Soup },
  { id: 'especial', titulo: 'Especiales', subtitulo: 'Fin de semana', icono: UtensilsCrossed },
]

export default function Menu() {
  const [categoria, setCategoria] = useState<CategoriaPlato>('almuerzo')
  const { platos, cargando, error } = usePlatos()
  const hoy = new Date().getDay()
  const visibles = platos.filter((p) => p.categoria === categoria)

  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-4xl font-bold">Nuestro menú</h1>

      <div className="mt-6 flex flex-wrap gap-3">
        {PESTANAS.map((p) => (
          <button
            key={p.id}
            type="button"
            aria-pressed={categoria === p.id}
            onClick={() => setCategoria(p.id)}
            className={`flex items-center gap-3 rounded-2xl border px-5 py-3 text-left transition-colors ${
              categoria === p.id
                ? 'border-barro-600 bg-barro-600 text-white'
                : 'border-crema-200 bg-white hover:bg-crema-100'
            }`}
          >
            <p.icono className="h-6 w-6" />
            <span>
              <span className="block font-semibold">{p.titulo}</span>
              <span className="block text-xs opacity-80">{p.subtitulo}</span>
            </span>
          </button>
        ))}
      </div>

      {categoria === 'almuerzo' && (
        <p className="mt-6 rounded-xl bg-crema-100 p-4 text-sm text-madera-800">
          {ALMUERZO_INCLUYE}
        </p>
      )}

      {cargando && <p className="mt-8 text-madera-800">Cargando el menú...</p>}
      {error && (
        <p role="alert" className="mt-8 rounded-xl bg-red-50 p-3 text-sm text-red-800">
          {error}
        </p>
      )}
      {!cargando && !error && visibles.length === 0 && (
        <p className="mt-8 text-madera-800">Pronto publicaremos los platos de esta sección.</p>
      )}

      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {visibles.map((p) => (
          <PlatoCard key={p.id} plato={p} esHoy={p.diaSemana === hoy} />
        ))}
      </div>
    </section>
  )
}