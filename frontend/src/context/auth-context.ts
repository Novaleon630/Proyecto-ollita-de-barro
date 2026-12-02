import { createContext, useContext } from 'react'

export interface UsuarioSesion {
  id: number
  nombre: string
  rol: 'cliente' | 'administrador'
}

export interface AuthContextValor {
  usuario: UsuarioSesion | null
  token: string | null
  iniciarSesion: (accessToken: string, usuario: UsuarioSesion) => void
  cerrarSesion: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValor | null>(null)

export function useAuth(): AuthContextValor {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider')
  return ctx
}