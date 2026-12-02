import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { UserPlus } from 'lucide-react'
import Campo from '../components/Campo'
import PasswordMeter from '../components/PasswordMeter'
import { api, ApiError } from '../lib/api'
import { CLASE_BOTON } from '../lib/estilos'
import { evaluarPassword } from '../lib/passwordStrength'

const VACIO = { nombre: '', telefono: '', correo: '', password: '', confirmacion: '' }

function validar(f: typeof VACIO): string | null {
  if (f.nombre.trim().length < 3) return 'Ingresa tu nombre completo.'
  if (!/^[67]\d{7}$/.test(f.telefono)) {
    return 'El teléfono debe tener 8 dígitos y empezar con 6 o 7.'
  }
  if (!/^\S+@\S+\.\S+$/.test(f.correo.trim())) return 'Ingresa un correo válido.'
  if (evaluarPassword(f.password) === 'debil') {
    return 'La contraseña es débil. Usa 8 o más caracteres combinando mayúsculas, minúsculas, números o símbolos.'
  }
  if (f.password !== f.confirmacion) return 'Las contraseñas no coinciden.'
  return null
}

export default function Registro() {
  const navigate = useNavigate()
  const [form, setForm] = useState(VACIO)
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  function cambiar(campo: keyof typeof VACIO, valor: string) {
    setForm((f) => ({ ...f, [campo]: valor }))
  }

  async function enviar(e: FormEvent) {
    e.preventDefault()
    const problema = validar(form)
    if (problema) {
      setError(problema)
      return
    }
    setError('')
    setEnviando(true)
    try {
      await api('/usuarios/registro', {
        metodo: 'POST',
        cuerpo: {
          nombre: form.nombre.trim(),
          telefono: form.telefono,
          correo: form.correo.trim(),
          password: form.password,
        },
      })
      navigate('/ingresar', { state: { mensaje: 'Cuenta creada. Ya puedes iniciar sesión.' } })
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Ocurrió un error inesperado')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <section className="mx-auto max-w-md px-4 py-10">
      <UserPlus className="h-9 w-9 text-barro-600" />
      <h1 className="mt-3 text-3xl font-bold">Crear cuenta</h1>
      <p className="mt-2 text-sm text-madera-800">
        Necesitas una cuenta para hacer pedidos. Usaremos tu teléfono para avisarte sobre tu
        pedido.
      </p>

      <form onSubmit={enviar} noValidate className="mt-6 space-y-4">
        <Campo
          etiqueta="Nombre completo"
          value={form.nombre}
          onChange={(e) => cambiar('nombre', e.target.value)}
          autoComplete="name"
          maxLength={100}
        />
        <Campo
          etiqueta="Teléfono (8 dígitos)"
          value={form.telefono}
          onChange={(e) => cambiar('telefono', e.target.value.replace(/\D/g, ''))}
          inputMode="numeric"
          maxLength={8}
          autoComplete="tel"
        />
        <Campo
          etiqueta="Correo electrónico"
          type="email"
          value={form.correo}
          onChange={(e) => cambiar('correo', e.target.value)}
          autoComplete="email"
        />
        <div>
          <Campo
            etiqueta="Contraseña"
            type="password"
            value={form.password}
            onChange={(e) => cambiar('password', e.target.value)}
            autoComplete="new-password"
            maxLength={64}
          />
          <PasswordMeter password={form.password} />
        </div>
        <Campo
          etiqueta="Confirmar contraseña"
          type="password"
          value={form.confirmacion}
          onChange={(e) => cambiar('confirmacion', e.target.value)}
          autoComplete="new-password"
          maxLength={64}
        />

        {error && (
          <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">
            {error}
          </p>
        )}

        <button type="submit" disabled={enviando} className={CLASE_BOTON}>
          {enviando ? 'Creando cuenta...' : 'Crear cuenta'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm">
        ¿Ya tienes cuenta?{' '}
        <Link to="/ingresar" className="font-semibold text-barro-700 underline">
          Ingresar
        </Link>
      </p>
    </section>
  )
}