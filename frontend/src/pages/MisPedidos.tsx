import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { ClipboardList, Clock } from 'lucide-react'
import { useAuth } from '../context/auth-context'
import { api, ApiError } from '../lib/api'
import { CLASE_BOTON, CLASE_INPUT } from '../lib/estilos'
import { formatearBs, formatearFecha } from '../lib/formato'

type EstadoPedido =
  | 'pendiente_pago'
  | 'pago_reportado'
  | 'pagado'
  | 'en_preparacion'
  | 'listo'
  | 'entregado'
  | 'cancelado'

interface ItemPedido {
  id: number
  nombrePlato: string
  precioUnitario: number
  cantidad: number
  nota: string | null
}

interface PedidoCliente {
  id: number
  estado: EstadoPedido
  horaRecojo: string
  total: number
  notas: string | null
  referenciaPago: string | null
  venceEn: string
  items: ItemPedido[]
}

const ETIQUETAS: Record<EstadoPedido, { texto: string; clase: string }> = {
  pendiente_pago: { texto: 'Pendiente de pago', clase: 'bg-amber-100 text-amber-900' },
  pago_reportado: { texto: 'Pago en revisión', clase: 'bg-blue-100 text-blue-900' },
  pagado: { texto: 'Pagado', clase: 'bg-green-100 text-green-900' },
  en_preparacion: { texto: 'En preparación', clase: 'bg-orange-100 text-orange-900' },
  listo: { texto: 'Listo para recoger', clase: 'bg-green-600 text-white' },
  entregado: { texto: 'Entregado', clase: 'bg-crema-200 text-madera-800' },
  cancelado: { texto: 'Cancelado', clase: 'bg-red-100 text-red-800' },
}

function PedidoCard({
  pedido,
  destacado,
  onReportar,
  onCancelar,
}: {
  pedido: PedidoCliente
  destacado: boolean
  onReportar: (id: number, referencia: string) => Promise<void>
  onCancelar: (id: number) => Promise<void>
}) {
  const [referencia, setReferencia] = useState('')
  const [sinQr, setSinQr] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const etiqueta = ETIQUETAS[pedido.estado]
  const puedeCancelar = pedido.estado === 'pendiente_pago' || pedido.estado === 'pago_reportado'

  async function reportar() {
    if (!referencia.trim()) return
    setEnviando(true)
    await onReportar(pedido.id, referencia.trim())
    setEnviando(false)
  }

  return (
    <article
      className={`rounded-2xl border bg-white p-5 ${
        destacado ? 'border-barro-500 ring-2 ring-barro-500/30' : 'border-crema-200'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-serif text-lg font-bold">Pedido #{pedido.id}</p>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${etiqueta.clase}`}>
          {etiqueta.texto}
        </span>
      </div>

      <p className="mt-2 flex items-center gap-2 text-sm text-madera-800">
        <Clock className="h-4 w-4 shrink-0 text-barro-600" />
        Recoger: {formatearFecha(pedido.horaRecojo)}
      </p>

      <ul className="mt-3 space-y-1 text-sm">
        {pedido.items.map((i) => (
          <li key={i.id}>
            {i.cantidad} x {i.nombrePlato}
            {i.nota ? <span className="text-madera-800"> ({i.nota})</span> : null}
          </li>
        ))}
      </ul>

      <p className="mt-3 font-serif text-xl font-bold text-barro-600">
        {formatearBs(pedido.total)}
      </p>

      {pedido.estado === 'pendiente_pago' && (
        <div className="mt-4 rounded-xl bg-crema-100 p-4">
          <p className="text-sm font-semibold">
            Paga {formatearBs(pedido.total)} con este QR antes de {formatearFecha(pedido.venceEn)}.
            Si no, el pedido se cancela solo.
          </p>
          <div className="mt-3 flex justify-center">
            {sinQr ? (
              <p className="text-sm text-madera-800">
                El QR de pago aún no está disponible. Comunícate con el restaurante.
              </p>
            ) : (
              <img
                src="/qr-pago.png"
                alt="Código QR para pagar"
                onError={() => setSinQr(true)}
                className="h-56 w-56 rounded-lg bg-white object-contain p-2"
              />
            )}
          </div>
          <label className="mt-3 block">
            <span className="mb-1 block text-sm font-semibold">
              Número de celular o referencia de tu pago
            </span>
            <input
              value={referencia}
              onChange={(e) => setReferencia(e.target.value)}
              maxLength={60}
              className={CLASE_INPUT}
            />
          </label>
          <button
            type="button"
            disabled={enviando || !referencia.trim()}
            onClick={() => void reportar()}
            className={`${CLASE_BOTON} mt-3`}
          >
            {enviando ? 'Enviando...' : 'Ya pagué'}
          </button>
        </div>
      )}

      {pedido.estado === 'pago_reportado' && (
        <p className="mt-4 rounded-xl bg-blue-50 p-3 text-sm text-blue-900">
          Recibimos tu aviso de pago (referencia: {pedido.referenciaPago}). El restaurante lo
          confirmará en breve.
        </p>
      )}

      {pedido.estado === 'listo' && (
        <p className="mt-4 rounded-xl bg-green-50 p-3 text-sm font-semibold text-green-900">
          Tu pedido está listo. Pasa a recogerlo.
        </p>
      )}

      {puedeCancelar && (
        <button
          type="button"
          onClick={() => void onCancelar(pedido.id)}
          className="mt-4 text-sm font-semibold text-barro-700 underline"
        >
          Cancelar pedido
        </button>
      )}
    </article>
  )
}

export default function MisPedidos() {
  const navigate = useNavigate()
  const location = useLocation()
  const { token, cerrarSesion } = useAuth()
  const t = token ?? undefined
  const destacadoId = (location.state as { pagarId?: number } | null)?.pagarId

  const [pedidos, setPedidos] = useState<PedidoCliente[]>([])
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
      setPedidos(await api<PedidoCliente[]>('/pedidos/mios', { token: t }))
    } catch (err) {
      await manejarError(err)
    } finally {
      setCargando(false)
    }
  }, [t, manejarError])

  // Carga al entrar y se actualiza sola cada 30 segundos para seguir el estado del pedido.
  useEffect(() => {
    void cargar()
    const id = window.setInterval(() => void cargar(), 30000)
    return () => window.clearInterval(id)
  }, [cargar])

  async function ejecutar(accion: () => Promise<unknown>, mensajeOk: string) {
    setError('')
    setAviso('')
    try {
      await accion()
      setAviso(mensajeOk)
      await cargar()
    } catch (err) {
      await manejarError(err)
    }
  }

  function reportar(id: number, referencia: string) {
    return ejecutar(
      () =>
        api(`/pedidos/${id}/reportar-pago`, {
          metodo: 'POST',
          cuerpo: { referenciaPago: referencia },
          token: t,
        }),
      'Recibimos tu aviso de pago. El restaurante lo confirmará en breve.',
    )
  }

  async function cancelar(id: number) {
    if (!window.confirm('¿Cancelar este pedido?')) return
    await ejecutar(
      () => api(`/pedidos/${id}/cancelar`, { metodo: 'POST', token: t }),
      'Pedido cancelado.',
    )
  }

  return (
    <section className="mx-auto max-w-3xl px-4 py-10">
      <div className="flex items-center gap-3">
        <ClipboardList className="h-8 w-8 text-barro-600" />
        <h1 className="text-3xl font-bold">Mis pedidos</h1>
      </div>
      <p className="mt-2 text-sm text-madera-800">Esta página se actualiza sola cada 30 segundos.</p>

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

      {cargando && <p className="mt-8 text-madera-800">Cargando tus pedidos...</p>}
      {!cargando && pedidos.length === 0 && (
        <div className="mt-8 text-madera-800">
          <p>Aún no tienes pedidos.</p>
          <Link to="/menu" className="mt-2 inline-block font-semibold text-barro-700 underline">
            Ver el menú
          </Link>
        </div>
      )}

      <div className="mt-6 space-y-4">
        {pedidos.map((p) => (
          <PedidoCard
            key={p.id}
            pedido={p}
            destacado={p.id === destacadoId}
            onReportar={reportar}
            onCancelar={cancelar}
          />
        ))}
      </div>
    </section>
  )
}