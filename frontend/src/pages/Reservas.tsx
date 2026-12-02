import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { CalendarCheck, Check, X } from 'lucide-react'
import { useAuth } from '../context/auth-context'
import { api, ApiError } from '../lib/api'
import { CLASE_BOTON, CLASE_INPUT } from '../lib/estilos'
import { fechaBolivia, formatearFecha } from '../lib/formato'

type EstadoReserva = 'pendiente' | 'confirmada' | 'completada' | 'no_asistio' | 'cancelada'

interface ReservaCliente {
  id: number
  inicio: string
  personas: number
  mesaNombre: string
  estado: EstadoReserva
  notas: string | null
}

const ETIQUETAS: Record<EstadoReserva, { texto: string; clase: string }> = {
  pendiente: { texto: 'Pendiente de confirmación', clase: 'bg-amber-100 text-amber-900' },
  confirmada: { texto: 'Confirmada', clase: 'bg-green-100 text-green-900' },
  completada: { texto: 'Atendida', clase: 'bg-crema-200 text-madera-800' },
  no_asistio: { texto: 'No asististe', clase: 'bg-red-100 text-red-800' },
  cancelada: { texto: 'Cancelada', clase: 'bg-red-100 text-red-800' },
}

export default function Reservas() {
  const navigate = useNavigate()
  const { usuario, token, cerrarSesion } = useAuth()
  const t = token ?? undefined

  const [fecha, setFecha] = useState('')
  const [hora, setHora] = useState('')
  const [personas, setPersonas] = useState('2')
  const [notas, setNotas] = useState('')
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [resultado, setResultado] = useState<{
    clave: string
    disponible: boolean
    error: string
  } | null>(null)
  const [reservas, setReservas] = useState<ReservaCliente[]>([])

  const n = Number(personas)
  const personasValidas = Number.isInteger(n) && n >= 1 && n <= 60
  const inicioIso = fecha && hora ? `${fecha}T${hora}:00-04:00` : ''
  const clave = inicioIso && personasValidas ? `${inicioIso}|${n}` : ''
  const disponibilidad = resultado?.clave === clave ? resultado : null

  const sesionVencida = useCallback(
    async (err: unknown): Promise<boolean> => {
      if (err instanceof ApiError && err.status === 401) {
        await cerrarSesion()
        navigate('/ingresar', { state: { mensaje: 'Tu sesión venció. Ingresa de nuevo.' } })
        return true
      }
      return false
    },
    [cerrarSesion, navigate],
  )

  // Consulta la disponibilidad al elegir día, hora y personas.
  useEffect(() => {
    if (!clave) return
    let vigente = true
    const id = window.setTimeout(async () => {
      try {
        const r = await api<{ disponible: boolean }>(
          `/reservas/disponibilidad?inicio=${encodeURIComponent(inicioIso)}&personas=${n}`,
        )
        if (vigente) setResultado({ clave, disponible: r.disponible, error: '' })
      } catch (err) {
        if (vigente) {
          setResultado({
            clave,
            disponible: false,
            error: err instanceof ApiError ? err.message : 'No se pudo consultar la disponibilidad.',
          })
        }
      }
    }, 400)
    return () => {
      vigente = false
      window.clearTimeout(id)
    }
  }, [clave, inicioIso, n])

  const cargar = useCallback(async () => {
    if (!t) return
    try {
      setReservas(await api<ReservaCliente[]>('/reservas/mias', { token: t }))
    } catch (err) {
      await sesionVencida(err)
    }
  }, [t, sesionVencida])

  useEffect(() => {
    if (!t) return
    void cargar()
    const id = window.setInterval(() => void cargar(), 30000)
    return () => window.clearInterval(id)
  }, [t, cargar])

  async function reservar(e: FormEvent) {
    e.preventDefault()
    if (!inicioIso) {
      setError('Elige el día y la hora de tu reserva.')
      return
    }
    if (!personasValidas) {
      setError('Indica cuántas personas serán (de 1 a 60).')
      return
    }
    setError('')
    setAviso('')
    setEnviando(true)
    try {
      await api('/reservas', {
        metodo: 'POST',
        token: t,
        cuerpo: { inicio: inicioIso, personas: n, notas: notas.trim() || undefined },
      })
      setAviso('Reserva enviada. El restaurante la confirmará pronto.')
      setNotas('')
      await cargar()
    } catch (err) {
      if (!(await sesionVencida(err))) {
        setError(err instanceof ApiError ? err.message : 'Ocurrió un error inesperado')
      }
    } finally {
      setEnviando(false)
    }
  }

  async function cancelar(id: number) {
    if (!window.confirm('¿Cancelar esta reserva?')) return
    setError('')
    setAviso('')
    try {
      await api(`/reservas/${id}/cancelar`, { metodo: 'POST', token: t })
      setAviso('Reserva cancelada.')
      await cargar()
    } catch (err) {
      if (!(await sesionVencida(err))) {
        setError(err instanceof ApiError ? err.message : 'Ocurrió un error inesperado')
      }
    }
  }

  return (
    <section className="mx-auto max-w-3xl px-4 py-10">
      <div className="flex items-center gap-3">
        <CalendarCheck className="h-8 w-8 text-barro-600" />
        <h1 className="text-3xl font-bold">Reservar mesa</h1>
      </div>
      <p className="mt-3 rounded-xl bg-crema-100 p-4 text-sm text-madera-800">
        Reservar mesa es para comer en el restaurante. Si solo quieres recoger tu comida, haz un{' '}
        <Link to="/menu" className="font-semibold text-barro-700 underline">
          pedido desde el menú
        </Link>
        . El mediodía es la hora de más afluencia: te recomendamos reservar con tiempo.
      </p>

      <form onSubmit={reservar} noValidate className="mt-6 space-y-4 rounded-2xl border border-crema-200 bg-white p-5">
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="block">
            <span className="mb-1 block text-sm font-semibold">Día</span>
            <input
              type="date"
              value={fecha}
              min={fechaBolivia(0)}
              max={fechaBolivia(30)}
              onChange={(e) => setFecha(e.target.value)}
              className={CLASE_INPUT}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-semibold">Hora</span>
            <input
              type="time"
              value={hora}
              step={900}
              onChange={(e) => setHora(e.target.value)}
              className={CLASE_INPUT}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-semibold">Personas</span>
            <input
              type="number"
              min={1}
              max={60}
              value={personas}
              onChange={(e) => setPersonas(e.target.value)}
              className={CLASE_INPUT}
            />
          </label>
        </div>

        {disponibilidad &&
          (disponibilidad.error ? (
            <p className="text-sm text-amber-900">{disponibilidad.error}</p>
          ) : disponibilidad.disponible ? (
            <p className="flex items-center gap-2 text-sm font-semibold text-green-800">
              <Check className="h-4 w-4" />
              Hay mesa disponible para ese horario.
            </p>
          ) : (
            <p className="flex items-center gap-2 text-sm font-semibold text-red-800">
              <X className="h-4 w-4" />
              No hay mesas disponibles en ese horario. Prueba con otro.
            </p>
          ))}

        <label className="block">
          <span className="mb-1 block text-sm font-semibold">Comentario (opcional)</span>
          <input
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            maxLength={255}
            placeholder="Por ejemplo: cumpleaños, silla para bebé"
            className={CLASE_INPUT}
          />
        </label>

        {error && (
          <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">
            {error}
          </p>
        )}
        {aviso && (
          <p role="status" className="rounded-xl bg-green-50 p-3 text-sm text-green-800">
            {aviso}
          </p>
        )}

        {usuario ? (
          <button type="submit" disabled={enviando} className={CLASE_BOTON}>
            {enviando ? 'Enviando...' : 'Reservar mesa'}
          </button>
        ) : (
          <div className="rounded-xl bg-crema-100 p-4 text-sm">
            <p className="font-semibold">Para reservar necesitas una cuenta.</p>
            <div className="mt-3 flex flex-wrap gap-3">
              <Link
                to="/ingresar"
                className="rounded-full bg-barro-600 px-5 py-2 font-semibold text-white hover:bg-barro-700"
              >
                Ingresar
              </Link>
              <Link
                to="/registro"
                className="rounded-full border border-barro-600 px-5 py-2 font-semibold text-barro-700 hover:bg-crema-200"
              >
                Crear cuenta
              </Link>
            </div>
          </div>
        )}
      </form>

      {usuario && (
        <div className="mt-10">
          <h2 className="text-2xl font-bold">Mis reservas</h2>
          {reservas.length === 0 && (
            <p className="mt-3 text-sm text-madera-800">Aún no tienes reservas.</p>
          )}
          <ul className="mt-4 space-y-3">
            {reservas.map((r) => {
              const etiqueta = ETIQUETAS[r.estado]
              const activa = r.estado === 'pendiente' || r.estado === 'confirmada'
              return (
                <li key={r.id} className="rounded-2xl border border-crema-200 bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-serif text-lg font-bold">{formatearFecha(r.inicio)}</p>
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${etiqueta.clase}`}>
                      {etiqueta.texto}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-madera-800">
                    {r.personas} persona(s) · {r.mesaNombre}
                    {r.notas ? ` · ${r.notas}` : ''}
                  </p>
                  {activa && (
                    <button
                      type="button"
                      onClick={() => void cancelar(r.id)}
                      className="mt-3 text-sm font-semibold text-barro-700 underline"
                    >
                      Cancelar reserva
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </section>
  )
}