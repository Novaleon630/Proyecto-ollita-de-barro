import { Link } from 'react-router'
import { ArrowRight, Flame, Soup } from 'lucide-react'
import PlatoCard from '../components/PlatoCard'
import { RESTAURANTE } from '../config/restaurante'
import { usePlatos } from '../hooks/usePlatos'

export default function Inicio() {
  const { platos, cargando, error } = usePlatos()
  const hoy = new Date().getDay()
  const esDiaDeSemana = hoy >= 1 && hoy <= 5
  const destacados = esDiaDeSemana
    ? platos.filter((p) => p.diaSemana === hoy)
    : platos.filter((p) => p.categoria === 'especial').slice(0, 3)

  return (
    <>
      <section className="bg-linear-to-br from-barro-700 to-madera-900 text-crema-50">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:py-24">
          <h1 className="max-w-2xl text-4xl font-bold leading-tight sm:text-5xl">
            {RESTAURANTE.nombre}
          </h1>
          <p className="mt-4 max-w-xl text-lg text-crema-100">
            {RESTAURANTE.lema}. Almuerzos de lunes a viernes y platos especiales para compartir
            en familia los fines de semana.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/menu"
              className="inline-flex items-center gap-2 rounded-full bg-maiz-400 px-6 py-3 font-semibold text-madera-900 hover:bg-maiz-500"
            >
              Ver el menú
              <ArrowRight className="h-5 w-5" />
            </Link>
            <Link
              to="/ingresar"
              className="inline-flex items-center gap-2 rounded-full border border-crema-100/60 px-6 py-3 font-semibold hover:bg-white/10"
            >
              Ingresar para pedir
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-6 px-4 py-12 sm:grid-cols-2">
        <div className="rounded-2xl bg-crema-100 p-6">
          <Soup className="h-9 w-9 text-barro-600" />
          <h2 className="mt-3 text-2xl font-bold">Almuerzos de lunes a viernes</h2>
          <p className="mt-2 text-madera-800">
            Cada día un plato distinto, con sopa, postre y refresco hervido incluidos.
          </p>
        </div>
        <div className="rounded-2xl bg-crema-100 p-6">
          <Flame className="h-9 w-9 text-barro-600" />
          <h2 className="mt-3 text-2xl font-bold">Especiales de fin de semana</h2>
          <p className="mt-2 text-madera-800">
            Platos más grandes y tradicionales, ideales para compartir en familia.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16">
        <h2 className="text-3xl font-bold">
          {esDiaDeSemana ? 'El almuerzo de hoy' : 'Especiales de fin de semana'}
        </h2>
        {cargando && <p className="mt-6 text-madera-800">Cargando...</p>}
        {error && (
          <p role="alert" className="mt-6 rounded-xl bg-red-50 p-3 text-sm text-red-800">
            {error}
          </p>
        )}
        {!cargando && !error && destacados.length === 0 && (
          <p className="mt-6 text-madera-800">Pronto publicaremos el menú de hoy.</p>
        )}
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {destacados.map((p) => (
            <PlatoCard key={p.id} plato={p} esHoy={esDiaDeSemana} />
          ))}
        </div>
      </section>
    </>
  )
}