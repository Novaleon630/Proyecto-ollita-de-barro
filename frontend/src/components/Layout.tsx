import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router'
import {
  ChefHat,
  LogIn,
  LogOut,
  Menu as MenuIcon,
  ShoppingCart,
  User,
  UserPlus,
  X,
} from 'lucide-react'
import { RESTAURANTE } from '../config/restaurante'
import { useAuth } from '../context/auth-context'
import { useCarrito } from '../context/cart-context'

// Lo que ven visitantes y clientes.
const ENLACES_PUBLICOS = [
  { ruta: '/', texto: 'Inicio' },
  { ruta: '/menu', texto: 'Menú' },
  { ruta: '/reservas', texto: 'Reservar mesa' },
  { ruta: '/sobre-nosotros', texto: 'Sobre nosotros' },
]
// Lo que ve el administrador.
const ENLACES_ADMIN = [
  { ruta: '/', texto: 'Inicio' },
  { ruta: '/menu', texto: 'Menú' },
  { ruta: '/admin/pedidos', texto: 'Panel' },
]

export default function Layout() {
  const [abierto, setAbierto] = useState(false)
  const { usuario, cerrarSesion } = useAuth()
  const { cantidadTotal } = useCarrito()
  const navigate = useNavigate()

  const esAdmin = usuario?.rol === 'administrador'
  const enlaces = esAdmin
    ? ENLACES_ADMIN
    : usuario
      ? [...ENLACES_PUBLICOS, { ruta: '/mis-pedidos', texto: 'Mis pedidos' }]
      : ENLACES_PUBLICOS

  const claseEnlace = ({ isActive }: { isActive: boolean }) =>
    `rounded-full px-4 py-2 text-sm font-semibold transition-colors ${isActive ? 'bg-barro-600 text-white' : 'text-madera-800 hover:bg-crema-200'
    }`

  async function salir() {
    setAbierto(false)
    await cerrarSesion()
    navigate('/')
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-crema-200 bg-crema-50/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3">
          <Link to="/" className="flex items-center gap-2" onClick={() => setAbierto(false)}>
            <ChefHat className="h-7 w-7 text-barro-600" />
            <span className="font-serif text-xl font-bold">{RESTAURANTE.nombre}</span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {enlaces.map((e) => (
              <NavLink key={e.ruta} to={e.ruta} end={e.ruta === '/'} className={claseEnlace}>
                {e.texto}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {!esAdmin && (
              <Link
                to="/carrito"
                aria-label="Ver mi pedido"
                onClick={() => setAbierto(false)}
                className="relative rounded-full p-2 hover:bg-crema-200"
              >
                <ShoppingCart className="h-6 w-6 text-barro-700" />
                {cantidadTotal > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-barro-600 px-1 text-xs font-bold text-white">
                    {cantidadTotal}
                  </span>
                )}
              </Link>
            )}

            <div className="hidden items-center gap-2 md:flex">
              {usuario ? (
                <>
                  <span className="flex max-w-40 items-center gap-2 truncate text-sm font-semibold">
                    <User className="h-4 w-4 shrink-0 text-barro-600" />
                    {usuario.nombre}
                  </span>
                  <button
                    type="button"
                    onClick={() => void salir()}
                    className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-barro-700 hover:bg-crema-200"
                  >
                    <LogOut className="h-4 w-4" />
                    Cerrar sesión
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/ingresar"
                    className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-barro-700 hover:bg-crema-200"
                  >
                    <LogIn className="h-4 w-4" />
                    Ingresar
                  </Link>
                  <Link
                    to="/registro"
                    className="inline-flex items-center gap-2 rounded-full bg-barro-600 px-4 py-2 text-sm font-semibold text-white hover:bg-barro-700"
                  >
                    <UserPlus className="h-4 w-4" />
                    Crear cuenta
                  </Link>
                </>
              )}
            </div>

            <button
              type="button"
              className="rounded-lg p-2 text-madera-800 hover:bg-crema-200 md:hidden"
              onClick={() => setAbierto(!abierto)}
              aria-label={abierto ? 'Cerrar menú' : 'Abrir menú'}
            >
              {abierto ? <X className="h-6 w-6" /> : <MenuIcon className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {abierto && (
          <div className="border-t border-crema-200 px-4 pb-4 md:hidden">
            <nav className="flex flex-col gap-1 pt-3">
              {enlaces.map((e) => (
                <NavLink
                  key={e.ruta}
                  to={e.ruta}
                  end={e.ruta === '/'}
                  className={claseEnlace}
                  onClick={() => setAbierto(false)}
                >
                  {e.texto}
                </NavLink>
              ))}
              {usuario ? (
                <>
                  <p className="px-4 pt-2 text-sm font-semibold text-madera-800">
                    Sesión: {usuario.nombre}
                  </p>
                  <button
                    type="button"
                    onClick={() => void salir()}
                    className="rounded-full px-4 py-2 text-left text-sm font-semibold text-barro-700 hover:bg-crema-200"
                  >
                    Cerrar sesión
                  </button>
                </>
              ) : (
                <>
                  <NavLink to="/ingresar" className={claseEnlace} onClick={() => setAbierto(false)}>
                    Ingresar
                  </NavLink>
                  <NavLink to="/registro" className={claseEnlace} onClick={() => setAbierto(false)}>
                    Crear cuenta
                  </NavLink>
                </>
              )}
            </nav>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-madera-900 text-crema-100">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-8 text-sm sm:flex-row sm:items-center sm:justify-between">
          <p className="font-serif text-lg font-semibold">{RESTAURANTE.nombre}</p>
          <p>{RESTAURANTE.lema}</p>
          <p>La Paz, Bolivia | Pedidos y reservas: {RESTAURANTE.telefono}</p>
          <p>
            © {new Date().getFullYear()} {RESTAURANTE.nombre}
          </p>
        </div>
      </footer>
    </div>
  )
}