import { useState } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router'
import {
  CalendarCheck,
  CalendarDays,
  ClipboardList,
  Home,
  Info,
  LogIn,
  LogOut,
  Menu as MenuIcon,
  Receipt,
  ShieldCheck,
  ShoppingCart,
  TrendingUp,
  User,
  UserPlus,
  UtensilsCrossed,
  X,
} from 'lucide-react'
import { RESTAURANTE } from '../config/restaurante'
import { useAuth } from '../context/auth-context'
import { useCarrito } from '../context/cart-context'

interface Enlace {
  ruta: string
  texto: string
  icono: LucideIcon
}

// Lo que ven todos (visitantes, clientes y administrador).
const ENLACES_GENERALES: Enlace[] = [
  { ruta: '/', texto: 'Inicio', icono: Home },
  { ruta: '/menu', texto: 'Menú', icono: UtensilsCrossed },
]
// Solo visitantes y clientes.
const ENLACES_CLIENTE: Enlace[] = [
  { ruta: '/reservas', texto: 'Reservar mesa', icono: CalendarDays },
  { ruta: '/sobre-nosotros', texto: 'Sobre nosotros', icono: Info },
]
// Solo el administrador (antes eran las pestañas de RutaAdmin).
const ENLACES_ADMIN: Enlace[] = [
  { ruta: '/admin/pedidos', texto: 'Pedidos', icono: ClipboardList },
  { ruta: '/admin/reservas', texto: 'Reservas', icono: CalendarCheck },
  { ruta: '/admin/platos', texto: 'Platos', icono: UtensilsCrossed },
  { ruta: '/admin/reportes', texto: 'Reportes', icono: TrendingUp },
  { ruta: '/admin/bitacora', texto: 'Bitácora', icono: ShieldCheck },
]

const ANIO = new Date().getFullYear()

// Estilo de cada enlace: resaltado cuando es la página actual.
const claseEnlace = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${isActive ? 'bg-barro-600 text-white' : 'text-crema-100 hover:bg-white/10'
  }`

function ListaEnlaces({ titulo, enlaces }: { titulo?: string; enlaces: Enlace[] }) {
  return (
    <div className="flex flex-col gap-1">
      {titulo && (
        <p className="px-3 pb-1 pt-4 text-xs font-bold uppercase tracking-wider text-crema-200/60">
          {titulo}
        </p>
      )}
      {enlaces.map((e) => (
        <NavLink key={e.ruta} to={e.ruta} end={e.ruta === '/'} className={claseEnlace}>
          <e.icono className="h-5 w-5 shrink-0" />
          {e.texto}
        </NavLink>
      ))}
    </div>
  )
}

export default function Layout() {
  // "abierto" solo se usa en el celular: muestra u oculta la barra lateral.
  const [abierto, setAbierto] = useState(false)
  const { usuario, cerrarSesion } = useAuth()
  const { cantidadTotal } = useCarrito()
  const navigate = useNavigate()

  const esAdmin = usuario?.rol === 'administrador'

  async function salir() {
    setAbierto(false)
    await cerrarSesion()
    navigate('/')
  }

  const barra = (
    <div
      className="flex h-full flex-col bg-madera-900 text-crema-100"
      // En el celular, al tocar cualquier enlace de la barra, la cerramos.
      onClick={(e) => {
        if ((e.target as HTMLElement).closest('a')) setAbierto(false)
      }}
    >
      <div className="flex items-center justify-between px-5 py-5">
        <Link to="/" className="flex items-center gap-2">
          <img src="/favicon.svg" alt="" className="h-9 w-9" />
          <span className="font-serif text-xl font-bold text-crema-50">{RESTAURANTE.nombre}</span>
        </Link>
        <button
          type="button"
          onClick={() => setAbierto(false)}
          aria-label="Cerrar menú"
          className="rounded-lg p-1 hover:bg-white/10 md:hidden"
        >
          <X className="h-6 w-6" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3">
        <ListaEnlaces enlaces={ENLACES_GENERALES} />
        {esAdmin ? (
          <ListaEnlaces titulo="Administración" enlaces={ENLACES_ADMIN} />
        ) : (
          <>
            <ListaEnlaces enlaces={ENLACES_CLIENTE} />
            <ListaEnlaces
              titulo="Mi cuenta"
              enlaces={usuario ? [{ ruta: '/mis-pedidos', texto: 'Mis pedidos', icono: Receipt }] : []}
            />
            <NavLink to="/carrito" className={claseEnlace}>
              <ShoppingCart className="h-5 w-5 shrink-0" />
              Mi pedido
              {cantidadTotal > 0 && (
                <span className="ml-auto flex h-6 min-w-6 items-center justify-center rounded-full bg-maiz-400 px-1.5 text-xs font-bold text-madera-900">
                  {cantidadTotal}
                </span>
              )}
            </NavLink>
          </>
        )}
      </nav>

      <div className="border-t border-white/10 p-3">
        {usuario ? (
          <>
            <p className="flex items-center gap-2 truncate px-3 py-2 text-sm font-semibold">
              <User className="h-5 w-5 shrink-0 text-maiz-400" />
              <span className="truncate">{usuario.nombre}</span>
            </p>
            <button
              type="button"
              onClick={() => void salir()}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-crema-100 hover:bg-white/10"
            >
              <LogOut className="h-5 w-5" />
              Cerrar sesión
            </button>
          </>
        ) : (
          <div className="flex flex-col gap-2">
            <NavLink to="/ingresar" className={claseEnlace}>
              <LogIn className="h-5 w-5" />
              Ingresar
            </NavLink>
            <Link
              to="/registro"
              className="flex items-center justify-center gap-2 rounded-xl bg-barro-600 px-3 py-2.5 text-sm font-semibold text-white hover:bg-barro-500"
            >
              <UserPlus className="h-5 w-5" />
              Crear cuenta
            </Link>
          </div>
        )}
      </div>
    </div>
  )

  return (
    <div className="min-h-screen">
      {/* Computadora: barra fija a la izquierda, siempre visible. */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 md:block">{barra}</aside>

      {/* Celular: barra superior con el botón ☰ y el carrito. */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-crema-200 bg-crema-50/95 px-4 py-3 backdrop-blur md:hidden">
        <button
          type="button"
          onClick={() => setAbierto(true)}
          aria-label="Abrir menú"
          className="rounded-lg p-2 text-madera-800 hover:bg-crema-200"
        >
          <MenuIcon className="h-6 w-6" />
        </button>
        <Link to="/" className="flex items-center gap-2">
          <img src="/favicon.svg" alt="" className="h-8 w-8" />
          <span className="font-serif text-lg font-bold">{RESTAURANTE.nombre}</span>
        </Link>
        {esAdmin ? (
          <span className="w-10" />
        ) : (
          <Link to="/carrito" aria-label="Ver mi pedido" className="relative rounded-full p-2 hover:bg-crema-200">
            <ShoppingCart className="h-6 w-6 text-barro-700" />
            {cantidadTotal > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-barro-600 px-1 text-xs font-bold text-white">
                {cantidadTotal}
              </span>
            )}
          </Link>
        )}
      </header>

      {/* Celular: la barra lateral se desliza desde la izquierda sobre un fondo oscuro. */}
      <div
        className={`fixed inset-0 z-50 md:hidden ${abierto ? '' : 'pointer-events-none'}`}
        aria-hidden={!abierto}
      >
        <div
          onClick={() => setAbierto(false)}
          className={`absolute inset-0 bg-black/50 transition-opacity ${abierto ? 'opacity-100' : 'opacity-0'}`}
        />
        <aside
          className={`absolute inset-y-0 left-0 w-72 max-w-[85%] shadow-xl transition-transform duration-300 ${abierto ? 'translate-x-0' : '-translate-x-full'
            }`}
        >
          {barra}
        </aside>
      </div>

      {/* El contenido deja libre el espacio de la barra (md:pl-64). */}
      <div className="flex min-h-screen flex-col md:pl-64">
        <main className="flex-1">
          <Outlet />
        </main>

        <footer className="bg-madera-900 text-crema-100">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-8 text-sm lg:flex-row lg:items-center lg:justify-between">
            <p className="font-serif text-lg font-semibold">{RESTAURANTE.nombre}</p>
            <p>{RESTAURANTE.lema}</p>
            <p>
              La Paz, Bolivia | Pedidos y reservas:{' '}
              {/* whitespace-nowrap: el numero nunca se parte en dos lineas.
                  tel: en el celular abre la llamada al tocarlo */}
              <a
                href={`tel:${RESTAURANTE.telefono.replace(/\s/g, '')}`}
                className="whitespace-nowrap font-semibold hover:text-maiz-400"
              >
                {RESTAURANTE.telefono}
              </a>
            </p>
            <p>
              © {ANIO} {RESTAURANTE.nombre}
            </p>
          </div>
        </footer>
      </div>
    </div>
  )
}