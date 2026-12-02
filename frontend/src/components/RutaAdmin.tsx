import { NavLink, Navigate, Outlet } from 'react-router'
import { CalendarCheck, ClipboardList, TrendingUp, UtensilsCrossed } from 'lucide-react'
import { useAuth } from '../context/auth-context'

const clasePestana = ({ isActive }: { isActive: boolean }) =>
  `inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
    isActive ? 'bg-barro-600 text-white' : 'text-madera-800 hover:bg-crema-200'
  }`

export default function RutaAdmin() {
  const { usuario } = useAuth()
  if (!usuario) return <Navigate to="/ingresar" replace />
  if (usuario.rol !== 'administrador') return <Navigate to="/" replace />

  return (
    <>
      <div className="border-b border-crema-200 bg-white">
        <nav className="mx-auto flex max-w-5xl flex-wrap gap-2 px-4 py-2">
          <NavLink to="/admin/pedidos" className={clasePestana}>
            <ClipboardList className="h-4 w-4" />
            Pedidos
          </NavLink>
          <NavLink to="/admin/reservas" className={clasePestana}>
            <CalendarCheck className="h-4 w-4" />
            Reservas
          </NavLink>
          <NavLink to="/admin/platos" className={clasePestana}>
            <UtensilsCrossed className="h-4 w-4" />
            Platos
          </NavLink>
          <NavLink to="/admin/reportes" className={clasePestana}>
            <TrendingUp className="h-4 w-4" />
            Reportes
          </NavLink>
        </nav>
      </div>
      <Outlet />
    </>
  )
}