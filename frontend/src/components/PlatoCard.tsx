import { useState } from 'react'
import { CalendarDays, Check, ShoppingCart, Star, UtensilsCrossed } from 'lucide-react'
import { useCarrito } from '../context/cart-context'
import { formatearBs } from '../lib/formato'
import { urlImagen } from '../lib/imagen'
import type { Plato } from '../types'
import { useAuth } from '../context/auth-context'

const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']

export default function PlatoCard({
  plato,
  esHoy = false,
}: {
  plato: Plato
  esHoy?: boolean
}) {
  const { agregar } = useCarrito()
  const { usuario } = useAuth()
  const esAdmin = usuario?.rol === 'administrador'
  const [agregado, setAgregado] = useState(false)

  function alAgregar() {
    agregar(plato)
    setAgregado(true)
    window.setTimeout(() => setAgregado(false), 1200)
  }

  return (
    <article
      className={`flex flex-col overflow-hidden rounded-2xl border border-crema-200 bg-white shadow-sm ${plato.disponible ? '' : 'opacity-60'
        }`}
    >
      {plato.imagenUrl ? (
        <img
          src={urlImagen(plato.imagenUrl)}
          alt={plato.nombre}
          loading="lazy"
          className="h-48 w-full object-cover"
        />
      ) : (
        <div className="flex h-48 w-full items-center justify-center bg-crema-100">
          <UtensilsCrossed className="h-12 w-12 text-barro-500/60" />
        </div>
      )}

      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-2">
          {plato.diaSemana !== undefined && (
            <span className="inline-flex items-center gap-1 rounded-full bg-crema-100 px-3 py-1 text-xs font-semibold text-barro-700">
              <CalendarDays className="h-3.5 w-3.5" />
              {DIAS[plato.diaSemana]}
            </span>
          )}
          {esHoy && (
            <span className="inline-flex items-center gap-1 rounded-full bg-barro-600 px-3 py-1 text-xs font-semibold text-white">
              <Star className="h-3.5 w-3.5" />
              Plato de hoy
            </span>
          )}
          {!plato.disponible && (
            <span className="rounded-full bg-madera-800 px-3 py-1 text-xs font-semibold text-white">
              Agotado
            </span>
          )}
        </div>

        <h3 className="mt-3 text-xl font-bold">{plato.nombre}</h3>
        {plato.nota && <p className="mt-1 text-sm font-semibold text-barro-500">{plato.nota}</p>}
        <p className="mt-2 flex-1 text-sm leading-relaxed text-madera-800">{plato.descripcion}</p>

        <div className="mt-4 flex items-center justify-between gap-3">
          <p className="font-serif text-2xl font-bold text-barro-600">
            {formatearBs(plato.precio)}
          </p>
          <button
            type="button"
            disabled={!plato.disponible}
            onClick={alAgregar}
            className={`inline-flex items-center gap-2 rounded-full bg-barro-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-barro-700 disabled:cursor-not-allowed disabled:opacity-50 ${esAdmin ? 'hidden' : ''}`}
          >
            {agregado ? <Check className="h-4 w-4" /> : <ShoppingCart className="h-4 w-4" />}
            {agregado ? 'Agregado' : 'Agregar'}
          </button>
        </div>
      </div>
    </article>
  )
}