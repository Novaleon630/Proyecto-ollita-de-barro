import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { KeyRound } from 'lucide-react'
import CaptchaField from '../components/CaptchaField'
import Campo from '../components/Campo'
import PasswordMeter from '../components/PasswordMeter'
import { useCaptcha } from '../hooks/useCaptcha'
import { api, ApiError } from '../lib/api'
import { CLASE_BOTON } from '../lib/estilos'
import { evaluarPassword } from '../lib/passwordStrength'

export default function Recuperar() {
  const navigate = useNavigate()
  const { captcha, cargando, recargar } = useCaptcha()
  const [paso, setPaso] = useState<1 | 2>(1)
  const [correo, setCorreo] = useState('')
  const [captchaTexto, setCaptchaTexto] = useState('')
  const [codigo, setCodigo] = useState('')
  const [nuevaPassword, setNuevaPassword] = useState('')
  const [confirmacion, setConfirmacion] = useState('')
  const [info, setInfo] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function pedirCodigo(e: FormEvent) {
    e.preventDefault()
    if (!/^\S+@\S+\.\S+$/.test(correo.trim()) || !captchaTexto.trim()) {
      setError('Ingresa un correo válido y la verificación.')
      return
    }
    if (!captcha) {
      setError('La verificación aún no está disponible. Genera otra imagen.')
      return
    }
    setError('')
    setEnviando(true)
    try {
      const r = await api<{ mensaje: string }>('/auth/olvide-password', {
        metodo: 'POST',
        cuerpo: {
          correo: correo.trim(),
          captchaId: captcha.captchaId,
          captchaTexto: captchaTexto.trim(),
        },
      })
      setInfo(r.mensaje)
      setPaso(2)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Ocurrió un error inesperado')
      setCaptchaTexto('')
      void recargar()
    } finally {
      setEnviando(false)
    }
  }

  async function restablecer(e: FormEvent) {
    e.preventDefault()
    if (!/^\d{6}$/.test(codigo)) {
      setError('El código debe tener 6 dígitos.')
      return
    }
    if (evaluarPassword(nuevaPassword) === 'debil') {
      setError('La contraseña es débil. Usa 8 o más caracteres combinando mayúsculas, minúsculas, números o símbolos.')
      return
    }
    if (nuevaPassword !== confirmacion) {
      setError('Las contraseñas no coinciden.')
      return
    }
    setError('')
    setEnviando(true)
    try {
      await api('/auth/restablecer-password', {
        metodo: 'POST',
        cuerpo: { correo: correo.trim(), codigo, nuevaPassword },
      })
      navigate('/ingresar', {
        state: { mensaje: 'Contraseña actualizada. Ya puedes iniciar sesión.' },
      })
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Ocurrió un error inesperado')
    } finally {
      setEnviando(false)
    }
  }

  function pedirOtro() {
    setPaso(1)
    setError('')
    setCodigo('')
    setCaptchaTexto('')
    void recargar()
  }

  return (
    <section className="mx-auto max-w-md px-4 py-10">
      <KeyRound className="h-9 w-9 text-barro-600" />
      <h1 className="mt-3 text-3xl font-bold">Recuperar contraseña</h1>

      {paso === 1 ? (
        <form onSubmit={pedirCodigo} noValidate className="mt-6 space-y-4">
          <p className="text-sm text-madera-800">
            Escribe el correo de tu cuenta y te enviaremos un código de 6 dígitos.
          </p>
          <Campo
            etiqueta="Correo electrónico"
            type="email"
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            autoComplete="email"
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
            {enviando ? 'Enviando...' : 'Enviar código'}
          </button>
        </form>
      ) : (
        <form onSubmit={restablecer} noValidate className="mt-6 space-y-4">
          <p role="status" className="rounded-xl bg-green-50 p-3 text-sm text-green-800">
            {info}
          </p>
          <Campo
            etiqueta="Código de 6 dígitos"
            value={codigo}
            onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ''))}
            inputMode="numeric"
            maxLength={6}
            autoComplete="one-time-code"
          />
          <div>
            <Campo
              etiqueta="Nueva contraseña"
              type="password"
              value={nuevaPassword}
              onChange={(e) => setNuevaPassword(e.target.value)}
              autoComplete="new-password"
              maxLength={64}
            />
            <PasswordMeter password={nuevaPassword} />
          </div>
          <Campo
            etiqueta="Confirmar nueva contraseña"
            type="password"
            value={confirmacion}
            onChange={(e) => setConfirmacion(e.target.value)}
            autoComplete="new-password"
            maxLength={64}
          />
          {error && (
            <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">
              {error}
            </p>
          )}
          <button type="submit" disabled={enviando} className={CLASE_BOTON}>
            {enviando ? 'Guardando...' : 'Cambiar contraseña'}
          </button>
          <button
            type="button"
            onClick={pedirOtro}
            className="w-full text-center text-sm font-semibold text-barro-700 underline"
          >
            Pedir otro código
          </button>
        </form>
      )}

      <p className="mt-6 text-center text-sm">
        <Link to="/ingresar" className="font-semibold text-barro-700 underline">
          Volver a ingresar
        </Link>
      </p>
    </section>
  )
}