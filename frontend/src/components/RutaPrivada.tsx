import { Navigate, Outlet } from 'react-router'
import { useAuth } from '../context/auth-context'

export default function RutaPrivada() {
  const { usuario } = useAuth()
  if (!usuario) return <Navigate to="/ingresar" replace />
  return <Outlet />
}