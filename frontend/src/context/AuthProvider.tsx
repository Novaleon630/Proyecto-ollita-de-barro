import { useCallback, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { api } from '../lib/api'
import { AuthContext } from './auth-context'
import type { UsuarioSesion } from './auth-context'

const CLAVE = 'ollita_sesion'

interface Sesion {
  accessToken: string
  usuario: UsuarioSesion
}

function tokenVigente(token: string): boolean {
  try {
    const parte = token.split('.')[1] ?? ''
    const payload = JSON.parse(atob(parte.replace(/-/g, '+').replace(/_/g, '/'))) as {
      exp?: number
    }
    return typeof payload.exp === 'number' && payload.exp * 1000 > Date.now()
  } catch {
    return false
  }
}

function leerSesion(): Sesion | null {
  try {
    const guardado = localStorage.getItem(CLAVE)
    if (!guardado) return null
    const sesion = JSON.parse(guardado) as Sesion
    return tokenVigente(sesion.accessToken) ? sesion : null
  } catch {
    return null
  }
}

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [sesion, setSesion] = useState<Sesion | null>(leerSesion)

  const iniciarSesion = useCallback((accessToken: string, usuario: UsuarioSesion) => {
    const nueva: Sesion = { accessToken, usuario }
    localStorage.setItem(CLAVE, JSON.stringify(nueva))
    setSesion(nueva)
  }, [])

  const cerrarSesion = useCallback(async () => {
    const actual = sesion
    localStorage.removeItem(CLAVE)
    setSesion(null)
    if (actual) {
      try {
        await api('/auth/logout', { metodo: 'POST', token: actual.accessToken })
      } catch {
        // Si el servidor no responde, la sesión local ya quedó cerrada.
      }
    }
  }, [sesion])

  const valor = useMemo(
        () => ({
      usuario: sesion?.usuario ?? null,
      token: sesion?.accessToken ?? null,
      iniciarSesion,
      cerrarSesion,
    }),
    [sesion, iniciarSesion, cerrarSesion],
  )

  return <AuthContext value={valor}>{children}</AuthContext>
}