import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { MessageCircle, Phone } from 'lucide-react'
import { RESTAURANTE } from '../config/restaurante'
import { useAuth } from '../context/auth-context'
import { api, ApiError } from '../lib/api'
import { fechaBolivia, formatearFecha } from '../lib/formato'

type EstadoReserva = 'pendiente' | 'confirmada' | 'completada' | 'no_asistio' | 'cancelada'

interface ReservaAdmin {
  id: number
  inicio: string
  personas: number
  mesaNombre: string
  estado: EstadoReserva
  notas: string | null
  cliente: { id: number; nombre: string; telefono: string } | null
  pedido: { id: number; items: { id: number; nombrePlato: string; cantidad: number }[] } | null
}

const ETIQUETAS: Record<EstadoReserva, { texto: string; clase: string }> = {
  pendiente: { texto: 'Por confirmar', clase: 'bg-amber-100 text-amber-900' },
  confirmada: { texto: 'Confirmada', clase: 'bg-green-100 text-green-900' },
  completada: { texto: 'Atendida', clase: 'bg-crema-200 text-madera-800' },
  no_asistio: { texto: 'No asistió', clase: 'bg-red-100 text-red-800' },
  cancelada: { texto: 'Cancelada', clase: 'bg-red-100 text-red-800' },
}

const ACCIONES: Partial<
  Record<EstadoReserva, { estado: EstadoReserva; texto: string; principal: boolean }[]>
> = {
  pendiente: [
    { estado: 'confirmada', texto: 'Confirmar', principal: true },
    { estado: 'cancelada', texto: 'Cancelar', principal: false },
  ],
  confirmada: [
    { estado: 'completada', texto: 'Marcar atendida', principal: true },
    { estado: 'no_asistio', texto: 'No asistió', principal: false },
    { estado: 'cancelada', texto: 'Cancelar', principal: false },
  ],
}

const FILTROS = [
  { valor: '', texto: 'Activas (por confirmar y confirmadas)' },
  { valor: 'completada', texto: 'Atendidas' },
  { valor: 'no_asistio', texto: 'No asistieron' },
  { valor: 'cancelada', texto: 'Canceladas' },
]

const CLASE_MINI =
  'inline-flex items-center gap-1 rounded-full border border-crema-200 px-3 py-1.5 text-sm font-semibold hover:bg-crema-100'

export default function AdminReservas() {
  const navigate = useNavigate()
  const { token, cerrarSesion } = useAuth()
  const t = token ?? undefined

  const [fecha, setFecha] = useState(fechaBolivia(0))
  const [estado, setEstado] = useState('')
  const [reservas, setReservas] = useState<ReservaAdmin[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')

  const manejarError = useCallback(
    async (err: unknown) => {
      if (err instanceof ApiError && err.status === 401) {
        await cerrarSesion()
        navigate('/ingresar', { state: { mensaje: 'Tu sesión venció. Ingresa de nuevo.' } })
        return
      }
      setError(err instanceof ApiError ? err.message : 'Ocurrió un error inesperado')
    },
    [cerrarSesion, navigate],
  )

  const cargar = useCallback(async () => {
    try {
      const params: string[] = []
      if (fecha) params.push(`fecha=${fecha}`)
      if (estado) params.push(`estado=${estado}`)
      const ruta = params.length ? `/reservas?${params.join('&')}` : '/reservas'
      setReservas(await api<ReservaAdmin[]>(ruta, { token: t }))
    } catch (err) {
      await manejarError(err)
    } finally {
      setCargando(false)
    }
  }, [fecha, estado, t, manejarError])

  useEffect(() => {
    void cargar()
    const id = window.setInterval(() => void cargar(), 30000)
    return () => window.clearInterval(id)
  }, [cargar])

  async function cambiar(r: ReservaAdmin, nuevo: EstadoReserva, texto: string) {
    if (
      (nuevo === 'cancelada' || nuevo === 'no_asistio') &&
      !window.confirm(`¿${texto} la reserva #${r.id}?`)
    ) {
      return
    }
    setError('')
    setAviso('')
    try {
      await api(`/reservas/${r.id}/estado`, { metodo: 'PATCH', cuerpo: { estado: nuevo }, token: t })
      setAviso(`Reserva #${r.id}: ${texto.toLowerCase()}.`)
      await cargar()
    } catch (err) {
      await manejarError(err)
    }
  }

  return (
    <section className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-3xl font-bold">Reservas de mesa</h1>

      <div className="mt-4 flex flex-wrap items-end gap-3">
        <label className="block">
          <span className="mb-1 block text-sm font-semibold">Día</span>
          <input
            type="date"
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
            className="rounded-xl border border-crema-200 bg-white px-4 py-2 text-sm"
          />
        </label>
        <button
          type="button"
          onClick={() => setFecha('')}
          className="rounded-full px-3 py-2 text-sm font-semibold text-barro-700 underline"
        >
          Ver todas las fechas
        </button>
        <label className="block">
          <span className="mb-1 block text-sm font-semibold">Estado</span>
          <select
            value={estado}
            onChange={(e) => setEstado(e.target.value)}
            className="rounded-xl border border-crema-200 bg-white px-4 py-2 text-sm font-semibold"
          >
            {FILTROS.map((f) => (
              <option key={f.valor} value={f.valor}>
                {f.texto}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="mt-2 text-sm text-madera-800">
        {reservas.length} reserva(s). Se actualiza sola cada 30 segundos.
      </p>

      {aviso && (
        <p role="status" className="mt-4 rounded-xl bg-green-50 p-3 text-sm text-green-800">
          {aviso}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">
          {error}
        </p>
      )}
      {cargando && <p className="mt-8 text-madera-800">Cargando reservas...</p>}
      {!cargando && reservas.length === 0 && (
        <p className="mt-8 text-madera-800">No hay reservas en esta vista.</p>
      )}

      <ul className="mt-6 space-y-4">
        {reservas.map((r) => {
          const etiqueta = ETIQUETAS[r.estado]
          const telefono = r.cliente?.telefono
          return (
            <li key={r.id} className="rounded-2xl border border-crema-200 bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-serif text-lg font-bold">{formatearFecha(r.inicio)}</p>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${etiqueta.clase}`}>
                  {etiqueta.texto}
                </span>
              </div>
              <p className="mt-2 text-sm">
                <span className="font-semibold">{r.cliente?.nombre ?? 'Cliente'}</span>
                {telefono ? ` · ${telefono}` : ''}
              </p>
              <p className="text-sm text-madera-800">
                {r.personas} persona(s) · {r.mesaNombre}
                {r.notas ? ` · ${r.notas}` : ''}
              </p>
              {r.pedido && (
                <p className="mt-2 text-sm">
                  Pedido asociado #{r.pedido.id}:{' '}
                  {r.pedido.items.map((i) => `${i.cantidad} x ${i.nombrePlato}`).join(', ')}
                </p>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                {(ACCIONES[r.estado] ?? []).map((a) => (
                  <button
                    key={a.estado}
                    type="button"
                    onClick={() => void cambiar(r, a.estado, a.texto)}
                    className={
                      a.principal
                        ? 'rounded-full bg-barro-600 px-4 py-2 text-sm font-semibold text-white hover:bg-barro-700'
                        : CLASE_MINI
                    }
                  >
                    {a.texto}
                  </button>
                ))}
                {telefono && (
                  <>
                    <a href={`tel:${telefono}`} className={CLASE_MINI}>
                      <Phone className="h-4 w-4" />
                      Llamar
                    </a>
                    <a
                      href={`https://wa.me/591${telefono}?text=${encodeURIComponent(
                        `Hola ${r.cliente?.nombre ?? ''}, te escribimos de ${RESTAURANTE.nombre} por tu reserva del ${formatearFecha(r.inicio)}.`,
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className={CLASE_MINI}
                    >
                      <MessageCircle className="h-4 w-4" />
                      WhatsApp
                    </a>
                  </>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}