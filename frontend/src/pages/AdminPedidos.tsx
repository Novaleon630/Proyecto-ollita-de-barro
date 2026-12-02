import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { MessageCircle, Phone } from 'lucide-react'
import { RESTAURANTE } from '../config/restaurante'
import { useAuth } from '../context/auth-context'
import { api, ApiError } from '../lib/api'
import { formatearBs, formatearFecha } from '../lib/formato'

type EstadoPedido =
  | 'pendiente_pago'
  | 'pago_reportado'
  | 'pagado'
  | 'en_preparacion'
  | 'listo'
  | 'entregado'
  | 'cancelado'

interface PedidoAdmin {
  id: number
  estado: EstadoPedido
  horaRecojo: string
  total: number
  notas: string | null
  referenciaPago: string | null
  cliente: { id: number; nombre: string; telefono: string } | null
  items: { id: number; nombrePlato: string; cantidad: number; nota: string | null }[]
}

const ETIQUETAS: Record<EstadoPedido, { texto: string; clase: string }> = {
  pendiente_pago: { texto: 'Esperando pago', clase: 'bg-amber-100 text-amber-900' },
  pago_reportado: { texto: 'Pago por confirmar', clase: 'bg-blue-100 text-blue-900' },
  pagado: { texto: 'Pagado', clase: 'bg-green-100 text-green-900' },
  en_preparacion: { texto: 'En preparación', clase: 'bg-orange-100 text-orange-900' },
  listo: { texto: 'Listo para recoger', clase: 'bg-green-600 text-white' },
  entregado: { texto: 'Entregado', clase: 'bg-crema-200 text-madera-800' },
  cancelado: { texto: 'Cancelado', clase: 'bg-red-100 text-red-800' },
}

const SIGUIENTE: Partial<Record<EstadoPedido, { estado: EstadoPedido; texto: string }>> = {
  pendiente_pago: { estado: 'pagado', texto: 'Confirmar pago' },
  pago_reportado: { estado: 'pagado', texto: 'Confirmar pago' },
  pagado: { estado: 'en_preparacion', texto: 'Empezar a preparar' },
  en_preparacion: { estado: 'listo', texto: 'Marcar listo' },
  listo: { estado: 'entregado', texto: 'Marcar entregado' },
}

const FILTROS = [
  { valor: '', texto: 'Activos' },
  { valor: 'pago_reportado', texto: 'Pago por confirmar' },
  { valor: 'pendiente_pago', texto: 'Esperando pago' },
  { valor: 'pagado', texto: 'Pagados' },
  { valor: 'en_preparacion', texto: 'En preparación' },
  { valor: 'listo', texto: 'Listos' },
  { valor: 'entregado', texto: 'Entregados' },
  { valor: 'cancelado', texto: 'Cancelados' },
]

const CLASE_MINI =
  'inline-flex items-center gap-1 rounded-full border border-crema-200 px-3 py-1.5 text-sm font-semibold hover:bg-crema-100'

export default function AdminPedidos() {
  const navigate = useNavigate()
  const { token, cerrarSesion } = useAuth()
  const t = token ?? undefined

  const [filtro, setFiltro] = useState('')
  const [pedidos, setPedidos] = useState<PedidoAdmin[]>([])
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
      const ruta = filtro ? `/pedidos?estado=${filtro}` : '/pedidos'
      setPedidos(await api<PedidoAdmin[]>(ruta, { token: t }))
    } catch (err) {
      await manejarError(err)
    } finally {
      setCargando(false)
    }
  }, [filtro, t, manejarError])

  // Se actualiza sola cada 20 segundos para que lleguen los pedidos nuevos.
  useEffect(() => {
    void cargar()
    const id = window.setInterval(() => void cargar(), 20000)
    return () => window.clearInterval(id)
  }, [cargar])

  async function cambiar(p: PedidoAdmin, estado: EstadoPedido, mensaje: string) {
    setError('')
    setAviso('')
    try {
      await api(`/pedidos/${p.id}/estado`, { metodo: 'PATCH', cuerpo: { estado }, token: t })
      setAviso(mensaje)
      await cargar()
    } catch (err) {
      await manejarError(err)
    }
  }

  function cancelar(p: PedidoAdmin) {
    if (!window.confirm(`¿Cancelar el pedido #${p.id}?`)) return
    void cambiar(p, 'cancelado', `Pedido #${p.id} cancelado.`)
  }

  return (
    <section className="mx-auto max-w-4xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Pedidos</h1>
        <select
          value={filtro}
          onChange={(e) => setFiltro(e.target.value)}
          className="rounded-xl border border-crema-200 bg-white px-4 py-2 text-sm font-semibold"
        >
          {FILTROS.map((f) => (
            <option key={f.valor} value={f.valor}>
              {f.texto}
            </option>
          ))}
        </select>
      </div>
      <p className="mt-2 text-sm text-madera-800">Se actualiza sola cada 20 segundos.</p>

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

      {cargando && <p className="mt-8 text-madera-800">Cargando pedidos...</p>}
      {!cargando && pedidos.length === 0 && (
        <p className="mt-8 text-madera-800">No hay pedidos en esta vista.</p>
      )}

      <ul className="mt-6 space-y-4">
        {pedidos.map((p) => {
          const etiqueta = ETIQUETAS[p.estado]
          const siguiente = SIGUIENTE[p.estado]
          const puedeCancelar = siguiente !== undefined
          const telefono = p.cliente?.telefono
          return (
            <li key={p.id} className="rounded-2xl border border-crema-200 bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-serif text-lg font-bold">Pedido #{p.id}</p>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${etiqueta.clase}`}>
                  {etiqueta.texto}
                </span>
              </div>

              <p className="mt-2 text-sm">
                <span className="font-semibold">{p.cliente?.nombre ?? 'Cliente'}</span>
                {telefono ? ` · ${telefono}` : ''}
              </p>
              <p className="text-sm text-madera-800">Recoge: {formatearFecha(p.horaRecojo)}</p>

              <ul className="mt-3 space-y-1 text-sm">
                {p.items.map((i) => (
                  <li key={i.id}>
                    {i.cantidad} x {i.nombrePlato}
                    {i.nota ? <span className="text-madera-800"> ({i.nota})</span> : null}
                  </li>
                ))}
              </ul>
              {p.notas && <p className="mt-2 text-sm italic">Comentario: {p.notas}</p>}

              <p className="mt-3 font-serif text-xl font-bold text-barro-600">
                {formatearBs(p.total)}
              </p>

              {p.estado === 'pago_reportado' && (
                <p className="mt-3 rounded-xl bg-blue-50 p-3 text-sm text-blue-900">
                  Referencia de pago: <strong>{p.referenciaPago}</strong>. Verifica en tu app del
                  banco que llegaron {formatearBs(p.total)} antes de confirmar.
                </p>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                {siguiente && (
                  <button
                    type="button"
                    onClick={() => void cambiar(p, siguiente.estado, `Pedido #${p.id}: ${siguiente.texto.toLowerCase()}.`)}
                    className="rounded-full bg-barro-600 px-4 py-2 text-sm font-semibold text-white hover:bg-barro-700"
                  >
                    {siguiente.texto}
                  </button>
                )}
                {puedeCancelar && (
                  <button type="button" onClick={() => cancelar(p)} className={CLASE_MINI}>
                    Cancelar
                  </button>
                )}
                {telefono && (
                  <>
                    <a href={`tel:${telefono}`} className={CLASE_MINI}>
                      <Phone className="h-4 w-4" />
                      Llamar
                    </a>
                    <a
                      href={`https://wa.me/591${telefono}?text=${encodeURIComponent(
                        `Hola ${p.cliente?.nombre ?? ''}, te escribimos de ${RESTAURANTE.nombre} por tu pedido #${p.id}.`,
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