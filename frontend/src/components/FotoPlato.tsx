import { useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { ImagePlus, Trash2, UtensilsCrossed } from 'lucide-react'
import { useAuth } from '../context/auth-context'
import { api, ApiError } from '../lib/api'
import { reducirImagen, urlImagen } from '../lib/imagen'

const CLASE_MINI =
  'inline-flex items-center gap-1 rounded-full border border-crema-200 px-3 py-1.5 text-sm font-semibold hover:bg-crema-100 disabled:cursor-not-allowed disabled:opacity-50'

export default function FotoPlato({
  plato,
  onActualizado,
}: {
  plato: { id: number; imagenUrl: string | null; eliminadoEn: string | null }
  onActualizado: () => Promise<void>
}) {
  const navigate = useNavigate()
  const { token, cerrarSesion } = useAuth()
  const entrada = useRef<HTMLInputElement>(null)
  const [trabajando, setTrabajando] = useState(false)
  const [mensaje, setMensaje] = useState('')
  const [error, setError] = useState('')

  async function manejarError(err: unknown) {
    if (err instanceof ApiError && err.status === 401) {
      await cerrarSesion()
      navigate('/ingresar', { state: { mensaje: 'Tu sesión venció. Ingresa de nuevo.' } })
      return
    }
    setError(err instanceof Error ? err.message : 'No se pudo procesar la imagen.')
  }

  async function subir(archivo: File) {
    setMensaje('')
    setError('')
    setTrabajando(true)
    try {
      const reducida = await reducirImagen(archivo)
      const datos = new FormData()
      datos.append('foto', reducida)
      await api(`/platos/${plato.id}/foto`, {
        metodo: 'POST',
        cuerpo: datos,
        token: token ?? undefined,
      })
      setMensaje('Foto guardada.')
      await onActualizado()
    } catch (err) {
      await manejarError(err)
    } finally {
      setTrabajando(false)
    }
  }

  async function quitar() {
    if (!window.confirm('¿Quitar la foto de este plato?')) return
    setMensaje('')
    setError('')
    setTrabajando(true)
    try {
      await api(`/platos/${plato.id}/foto`, { metodo: 'DELETE', token: token ?? undefined })
      setMensaje('Foto quitada.')
      await onActualizado()
    } catch (err) {
      await manejarError(err)
    } finally {
      setTrabajando(false)
    }
  }

  const bloqueado = trabajando || plato.eliminadoEn !== null

  return (
    <div className="mb-3 flex flex-wrap items-center gap-3">
      {plato.imagenUrl ? (
        <img
          src={urlImagen(plato.imagenUrl)}
          alt=""
          className="h-20 w-28 rounded-lg object-cover"
        />
      ) : (
        <div className="flex h-20 w-28 items-center justify-center rounded-lg bg-crema-100">
          <UtensilsCrossed className="h-7 w-7 text-barro-500/60" />
        </div>
      )}

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={bloqueado}
            onClick={() => entrada.current?.click()}
            className={CLASE_MINI}
          >
            <ImagePlus className="h-4 w-4" />
            {trabajando ? 'Procesando...' : plato.imagenUrl ? 'Cambiar foto' : 'Subir foto'}
          </button>
          {plato.imagenUrl && (
            <button type="button" disabled={bloqueado} onClick={() => void quitar()} className={CLASE_MINI}>
              <Trash2 className="h-4 w-4" />
              Quitar foto
            </button>
          )}
        </div>
        {mensaje && <p className="text-sm text-green-800">{mensaje}</p>}
        {error && <p className="text-sm text-red-800">{error}</p>}
      </div>

      <input
        ref={entrada}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const archivo = e.target.files?.[0]
          e.target.value = ''
          if (archivo) void subir(archivo)
        }}
      />
    </div>
  )
}