import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react'
import { useAuth } from '../context/auth-context'
import { useCarrito } from '../context/cart-context'
import { api, ApiError } from '../lib/api'
import { CLASE_BOTON, CLASE_INPUT } from '../lib/estilos'
import { fechaBolivia, formatearBs } from '../lib/formato'

export default function Carrito() {
  const navigate = useNavigate()
  const { usuario, token, cerrarSesion } = useAuth()
  const { items, total, cambiarCantidad, cambiarNota, quitar, vaciar } = useCarrito()
  const [fecha, setFecha] = useState('')
  const [hora, setHora] = useState('')
  const [notas, setNotas] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  if (items.length === 0) {
    return (
      <section className="mx-auto max-w-xl px-4 py-20 text-center">
        <ShoppingCart className="mx-auto h-12 w-12 text-barro-600" />
        <h1 className="mt-4 text-3xl font-bold">Tu pedido está vacío</h1>
        <p className="mt-2 text-madera-800">Agrega platos desde el menú para empezar.</p>
        <Link
          to="/menu"
          className="mt-6 inline-block rounded-full bg-barro-600 px-6 py-3 font-semibold text-white hover:bg-barro-700"
        >
          Ver el menú
        </Link>
      </section>
    )
  }

  async function confirmar(e: FormEvent) {
    e.preventDefault()
    if (!fecha || !hora) {
      setError('Elige el día y la hora en que pasarás a recoger tu pedido.')
      return
    }
    setError('')
    setEnviando(true)
    try {
      const pedido = await api<{ id: number }>('/pedidos', {
        metodo: 'POST',
        token: token ?? undefined,
        cuerpo: {
          horaRecojo: `${fecha}T${hora}:00-04:00`,
          notas: notas.trim() || undefined,
          items: items.map((i) => ({
            platoId: i.platoId,
            cantidad: i.cantidad,
            nota: i.nota.trim() || undefined,
          })),
        },
      })
      vaciar()
      navigate('/mis-pedidos', { state: { pagarId: pedido.id } })
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        await cerrarSesion()
        navigate('/ingresar', {
          state: { mensaje: 'Tu sesión venció. Ingresa de nuevo: tu pedido sigue guardado.' },
        })
        return
      }
      setError(err instanceof ApiError ? err.message : 'Ocurrió un error inesperado')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <section className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-bold">Mi pedido</h1>

      <ul className="mt-6 space-y-3">
        {items.map((i) => (
          <li key={i.platoId} className="rounded-2xl border border-crema-200 bg-white p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-serif text-lg font-bold">{i.nombre}</p>
                <p className="text-sm text-madera-800">{formatearBs(i.precio)} c/u</p>
              </div>
              <p className="font-serif text-lg font-bold text-barro-600">
                {formatearBs(i.precio * i.cantidad)}
              </p>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center rounded-full border border-crema-200">
                <button
                  type="button"
                  aria-label="Quitar una unidad"
                  onClick={() => cambiarCantidad(i.platoId, i.cantidad - 1)}
                  className="rounded-full p-2 hover:bg-crema-100"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="min-w-8 text-center font-semibold">{i.cantidad}</span>
                <button
                  type="button"
                  aria-label="Agregar una unidad"
                  onClick={() => cambiarCantidad(i.platoId, i.cantidad + 1)}
                  className="rounded-full p-2 hover:bg-crema-100"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => quitar(i.platoId)}
                className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-semibold text-barro-700 hover:bg-crema-100"
              >
                <Trash2 className="h-4 w-4" />
                Quitar
              </button>
            </div>

            <input
              value={i.nota}
              onChange={(e) => cambiarNota(i.platoId, e.target.value)}
              maxLength={120}
              placeholder="Indicaciones (por ejemplo: sin picante, sin cebolla)"
              className={`${CLASE_INPUT} mt-3`}
            />
          </li>
        ))}
      </ul>

      <div className="mt-6 flex items-center justify-between rounded-2xl bg-crema-100 p-4">
        <span className="font-semibold">Total estimado</span>
        <span className="font-serif text-2xl font-bold text-barro-600">{formatearBs(total)}</span>
      </div>
      <p className="mt-2 text-xs text-madera-800">
        El total final lo calcula el sistema con los precios vigentes al confirmar.
      </p>

      {!usuario ? (
        <div className="mt-8 rounded-2xl border border-crema-200 bg-white p-5">
          <h2 className="text-xl font-bold">Para confirmar necesitas una cuenta</h2>
          <p className="mt-2 text-sm text-madera-800">
            Tu pedido queda guardado en este navegador mientras ingresas o creas tu cuenta.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              to="/ingresar"
              className="rounded-full bg-barro-600 px-6 py-3 font-semibold text-white hover:bg-barro-700"
            >
              Ingresar
            </Link>
            <Link
              to="/registro"
              className="rounded-full border border-barro-600 px-6 py-3 font-semibold text-barro-700 hover:bg-crema-100"
            >
              Crear cuenta
            </Link>
          </div>
        </div>
      ) : (
        <form
          onSubmit={confirmar}
          noValidate
          className="mt-8 space-y-4 rounded-2xl border border-crema-200 bg-white p-5"
        >
          <h2 className="text-xl font-bold">¿Cuándo pasas a recoger?</h2>
          <p className="text-sm text-madera-800">
            Los almuerzos se sirven de lunes a viernes, cada uno en su día, y los platos
            especiales sábados y domingos. Pagas con QR después de confirmar.
          </p>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-sm font-semibold">Día</span>
              <input
                type="date"
                value={fecha}
                min={fechaBolivia(0)}
                max={fechaBolivia(7)}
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
          </div>

          <label className="block">
            <span className="mb-1 block text-sm font-semibold">Comentario (opcional)</span>
            <input
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
              maxLength={255}
              className={CLASE_INPUT}
            />
          </label>

          {error && (
            <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">
              {error}
            </p>
          )}

          <button type="submit" disabled={enviando} className={CLASE_BOTON}>
            {enviando ? 'Confirmando...' : 'Confirmar pedido'}
          </button>
        </form>
      )}
    </section>
  )
}