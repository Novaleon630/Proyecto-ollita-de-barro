import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { LogIn } from 'lucide-react'
import CaptchaField from '../components/CaptchaField'
import Campo from '../components/Campo'
import { useAuth } from '../context/auth-context'
import type { UsuarioSesion } from '../context/auth-context'
import { useCaptcha } from '../hooks/useCaptcha'
import { api, ApiError } from '../lib/api'
import { CLASE_BOTON } from '../lib/estilos'

export default function Ingresar() {
  const location = useLocation()
  const { usuario, iniciarSesion } = useAuth()
  const { captcha, cargando, recargar } = useCaptcha()
  const [correo, setCorreo] = useState('')
  const [password, setPassword] = useState('')
  const [captchaTexto, setCaptchaTexto] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  const mensaje = (location.state as { mensaje?: string } | null)?.mensaje

  if (usuario) return <Navigate to="/" replace />

  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (!correo.trim() || !password || !captchaTexto.trim()) {
      setError('Completa tu correo, tu contraseña y la verificación.')
      return
    }
    if (!captcha) {
      setError('La verificación aún no está disponible. Genera otra imagen.')
      return
    }
    setError('')
    setEnviando(true)
    try {
      const r = await api<{ accessToken: string; usuario: UsuarioSesion }>('/auth/login', {
        metodo: 'POST',
        cuerpo: {
          correo: correo.trim(),
          password,
          captchaId: captcha.captchaId,
          captchaTexto: captchaTexto.trim(),
        },
      })
      iniciarSesion(r.accessToken, r.usuario)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Ocurrió un error inesperado')
      setCaptchaTexto('')
      void recargar()
    } finally {
      setEnviando(false)
    }
  }

  return (
    <section className="mx-auto max-w-md px-4 py-10">
      <LogIn className="h-9 w-9 text-barro-600" />
      <h1 className="mt-3 text-3xl font-bold">Ingresar</h1>

      {mensaje && (
        <p role="status" className="mt-4 rounded-xl bg-green-50 p-3 text-sm text-green-800">
          {mensaje}
        </p>
      )}

      <form onSubmit={enviar} noValidate className="mt-6 space-y-4">
        <Campo
          etiqueta="Correo electrónico"
          type="email"
          value={correo}
          onChange={(e) => setCorreo(e.target.value)}
          autoComplete="email"
        />
        <Campo
          etiqueta="Contraseña"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
        />
        <CaptchaField
          captcha={captcha}
          cargando={cargando}
          valor={captchaTexto}
          onChange={setCaptchaTexto}
          onRecargar={() => void recargar()}
        />

        {error && (
          <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">
            {error}
          </p>
        )}

        <button type="submit" disabled={enviando} className={CLASE_BOTON}>
          {enviando ? 'Ingresando...' : 'Ingresar'}
        </button>
      </form>

      <div className="mt-6 space-y-2 text-center text-sm">
        <p>
          <Link to="/recuperar" className="font-semibold text-barro-700 underline">
            ¿Se olvidó la contraseña?
          </Link>
        </p>
        <p>
          ¿No tienes cuenta?{' '}
          <Link to="/registro" className="font-semibold text-barro-700 underline">
            Crear cuenta
          </Link>
        </p>
      </div>
    </section>
  )
}