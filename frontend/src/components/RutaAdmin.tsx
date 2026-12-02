import { Navigate, Outlet } from 'react-router'
import { useAuth } from '../context/auth-context'

// Protege las páginas /admin/*: solo entra el administrador.
// Los enlaces a Pedidos, Reservas, Platos y Reportes ahora están en la barra lateral (Layout).
export default function RutaAdmin() {
  const { usuario } = useAuth()
  if (!usuario) return <Navigate to="/ingresar" replace />
  if (usuario.rol !== 'administrador') return <Navigate to="/" replace />

  return <Outlet />
}
