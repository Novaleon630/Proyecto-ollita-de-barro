import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import Layout from './components/Layout'
import RutaAdmin from './components/RutaAdmin'
import RutaPrivada from './components/RutaPrivada'
import AuthProvider from './context/AuthProvider'
import CartProvider from './context/CartProvider'
import AdminPedidos from './pages/AdminPedidos'
import AdminPlatos from './pages/AdminPlatos'
import AdminReportes from './pages/AdminReportes'
import AdminReservas from './pages/AdminReservas'
import Carrito from './pages/Carrito'
import EnConstruccion from './pages/EnConstruccion'
import Ingresar from './pages/Ingresar'
import Inicio from './pages/Inicio'
import Menu from './pages/Menu'
import MisPedidos from './pages/MisPedidos'
import Recuperar from './pages/Recuperar'
import Registro from './pages/Registro'
import Reservas from './pages/Reservas'
import SobreNosotros from './pages/SobreNosotros'
import AdminBitacora from './pages/AdminBitacora'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Inicio />} />
              <Route path="menu" element={<Menu />} />
              <Route path="reservas" element={<Reservas />} />
              <Route path="sobre-nosotros" element={<SobreNosotros />} />
              <Route path="historia" element={<Navigate to="/sobre-nosotros" replace />} />
              <Route path="contacto" element={<Navigate to="/sobre-nosotros" replace />} />
              <Route path="carrito" element={<Carrito />} />
              <Route path="ingresar" element={<Ingresar />} />
              <Route path="registro" element={<Registro />} />
              <Route path="recuperar" element={<Recuperar />} />
              <Route element={<RutaPrivada />}>
                <Route path="mis-pedidos" element={<MisPedidos />} />
              </Route>
              <Route path="admin" element={<RutaAdmin />}>
                <Route path="pedidos" element={<AdminPedidos />} />
                <Route path="reservas" element={<AdminReservas />} />
                <Route path="platos" element={<AdminPlatos />} />
                <Route path="reportes" element={<AdminReportes />} />
                <Route path="bitacora" element={<AdminBitacora />} />
              </Route>
              <Route path="*" element={<EnConstruccion titulo="Página no encontrada" />} />
            </Route>
          </Routes>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}