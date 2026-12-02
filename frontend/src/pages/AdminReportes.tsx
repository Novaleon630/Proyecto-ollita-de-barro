import { useCallback, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { FileDown, TrendingDown, TrendingUp } from 'lucide-react'
import { GraficoBarras, GraficoTorta } from '../components/graficos'
import { useAuth } from '../context/auth-context'
import { api, ApiError, descargarArchivo } from '../lib/api'
import { fechaBolivia, formatearBs } from '../lib/formato'

interface Resumen {
  dias: number
  totalVentas: number
  pedidosPagados: number
  ticketPromedio: number
  totalAnterior: number
  variacion: number | null
  ventasPorDia: { fecha: string; total: number }[]
  platosTop: { nombre: string; unidades: number }[]
  ventasPorCategoria: { categoria: string; total: number }[]
  pedidosPorEstado: { estado: string; cantidad: number }[]
}

const PERIODOS = [7, 30, 90]

const ESTADOS: Record<string, { texto: string; color: string }> = {
  pendiente_pago: { texto: 'Esperando pago', color: '#e8b04a' },
  pago_reportado: { texto: 'Pago por confirmar', color: '#4a7ba6' },
  pagado: { texto: 'Pagado', color: '#5b8c5a' },
  en_preparacion: { texto: 'En preparación', color: '#d9822b' },
  listo: { texto: 'Listo', color: '#2f7d4f' },
  entregado: { texto: 'Entregado', color: '#7aa874' },
  cancelado: { texto: 'Cancelado', color: '#b23a3a' },
}

const CATEGORIAS: Record<string, { texto: string; color: string }> = {
  almuerzo: { texto: 'Almuerzos', color: '#b5532f' },
  especial: { texto: 'Especiales', color: '#e8b04a' },
}

function Tarjeta({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-crema-200 bg-white p-4">
      <p className="text-sm font-semibold text-madera-800">{titulo}</p>
      {children}
    </div>
  )
}

function Panel({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-crema-200 bg-white p-5">
      <h2 className="mb-4 text-lg font-bold">{titulo}</h2>
      {children}
    </div>
  )
}

export default function AdminReportes() {
  const navigate = useNavigate()
  const { token, cerrarSesion } = useAuth()
  const t = token ?? undefined

  const [dias, setDias] = useState(30)
  const [datos, setDatos] = useState<Resumen | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [descargando, setDescargando] = useState(false)

  const cargar = useCallback(async () => {
    setCargando(true)
    setError('')
    try {
      setDatos(await api<Resumen>(`/reportes/resumen?dias=${dias}`, { token: t }))
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        await cerrarSesion()
        navigate('/ingresar', { state: { mensaje: 'Tu sesión venció. Ingresa de nuevo.' } })
        return
      }
      setError(err instanceof ApiError ? err.message : 'Ocurrió un error inesperado')
    } finally {
      setCargando(false)
    }
  }, [dias, t, cerrarSesion, navigate])

  useEffect(() => {
    void cargar()
  }, [cargar])

  // Pide al backend el PDF del período seleccionado (7, 30 o 90 días) y lo descarga.
  const descargarPdf = async () => {
    setDescargando(true)
    setError('')
    try {
      await descargarArchivo(
        `/reportes/pdf?dias=${dias}`,
        `reporte-ganancias-${fechaBolivia()}.pdf`,
        t,
      )
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        await cerrarSesion()
        navigate('/ingresar', { state: { mensaje: 'Tu sesión venció. Ingresa de nuevo.' } })
        return
      }
      setError(err instanceof ApiError ? err.message : 'No se pudo generar el PDF')
    } finally {
      setDescargando(false)
    }
  }

  const sube = datos !== null && datos.variacion !== null && datos.variacion >= 0

  return (
    <section className="mx-auto max-w-5xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Reportes y estadísticas</h1>
        <div className="flex flex-wrap gap-2">
          {PERIODOS.map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={dias === p}
              onClick={() => setDias(p)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                dias === p
                  ? 'bg-barro-600 text-white'
                  : 'border border-crema-200 bg-white hover:bg-crema-100'
              }`}
            >
              {p} días
            </button>
          ))}
          <button
            type="button"
            onClick={() => void descargarPdf()}
            disabled={descargando || !datos}
            className="flex items-center gap-2 rounded-full bg-madera-800 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-madera-900 disabled:opacity-50"
          >
            <FileDown className="h-4 w-4" />
            {descargando ? 'Generando...' : 'Descargar PDF'}
          </button>
        </div>
      </div>
      <p className="mt-2 text-sm text-madera-800">
        Cuenta los pedidos en línea ya pagados, por su día de recojo. Las ventas en el mostrador
        todavía no se registran en el sistema.
      </p>

      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">
          {error}
        </p>
      )}
      {cargando && !datos && <p className="mt-8 text-madera-800">Cargando estadísticas...</p>}

      {datos && (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Tarjeta titulo="Ventas del período">
              <p className="mt-1 font-serif text-2xl font-bold text-barro-600">
                {formatearBs(datos.totalVentas)}
              </p>
            </Tarjeta>
            <Tarjeta titulo="Pedidos pagados">
              <p className="mt-1 font-serif text-2xl font-bold text-barro-600">
                {datos.pedidosPagados}
              </p>
            </Tarjeta>
            <Tarjeta titulo="Ticket promedio">
              <p className="mt-1 font-serif text-2xl font-bold text-barro-600">
                {formatearBs(datos.ticketPromedio)}
              </p>
            </Tarjeta>
            <Tarjeta titulo="Frente al período anterior">
              {datos.variacion === null ? (
                <p className="mt-1 text-sm text-madera-800">
                  No hubo ventas en el período anterior para comparar.
                </p>
              ) : (
                <>
                  <p
                    className={`mt-1 flex items-center gap-2 font-serif text-2xl font-bold ${
                      sube ? 'text-green-700' : 'text-red-700'
                    }`}
                  >
                    {sube ? <TrendingUp className="h-6 w-6" /> : <TrendingDown className="h-6 w-6" />}
                    {sube ? '+' : ''}
                    {datos.variacion}%
                  </p>
                  <p className="text-xs text-madera-800">
                    Antes: {formatearBs(datos.totalAnterior)}
                  </p>
                </>
              )}
            </Tarjeta>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <div className="lg:col-span-2">
              <Panel titulo="Ventas por día">
                <GraficoBarras
                  datos={datos.ventasPorDia.map((d) => ({
                    etiqueta: `${d.fecha.slice(8, 10)}/${d.fecha.slice(5, 7)}`,
                    valor: d.total,
                  }))}
                  formato={(n) => `Bs ${Math.round(n)}`}
                />
              </Panel>
            </div>

            <Panel titulo="Platos más vendidos (unidades)">
              <GraficoBarras
                datos={datos.platosTop.map((p) => ({ etiqueta: p.nombre, valor: p.unidades }))}
                formato={(n) => `${n} u.`}
                color="bg-maiz-500"
              />
            </Panel>

            <Panel titulo="Ventas por categoría">
              <GraficoTorta
                datos={datos.ventasPorCategoria.map((c) => ({
                  etiqueta: CATEGORIAS[c.categoria]?.texto ?? c.categoria,
                  valor: c.total,
                  color: CATEGORIAS[c.categoria]?.color ?? '#9a8f85',
                }))}
                formato={formatearBs}
              />
            </Panel>

            <div className="lg:col-span-2">
              <Panel titulo="Estado de los pedidos del período">
                <GraficoTorta
                  datos={datos.pedidosPorEstado.map((e) => ({
                    etiqueta: ESTADOS[e.estado]?.texto ?? e.estado,
                    valor: e.cantidad,
                    color: ESTADOS[e.estado]?.color ?? '#9a8f85',
                  }))}
                />
              </Panel>
            </div>
          </div>
        </>
      )}
    </section>
  )
}