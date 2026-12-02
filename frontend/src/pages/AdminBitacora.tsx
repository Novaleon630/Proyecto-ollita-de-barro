import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { ChevronLeft, ChevronRight, LogIn, LogOut, Search } from 'lucide-react'
import { useAuth } from '../context/auth-context'
import { api, ApiError } from '../lib/api'
import { formatearFecha } from '../lib/formato'

type Evento = 'ingreso' | 'salida'

interface Registro {
    id: number
    usuarioId: number
    correo: string
    evento: Evento
    ip: string
    navegador: string
    fecha: string
}

interface Pagina {
    registros: Registro[]
    total: number
    pagina: number
    paginas: number
}

const FILTROS: { valor: '' | Evento; texto: string }[] = [
    { valor: '', texto: 'Todos' },
    { valor: 'ingreso', texto: 'Ingresos' },
    { valor: 'salida', texto: 'Salidas' },
]

// El navegador llega como un texto largo ("Mozilla/5.0 (Windows NT 10.0...) Chrome/131...").
// Aquí lo resumimos a algo legible como "Chrome · Windows".
function resumirNavegador(ua: string): string {
    const nav = /Edg\//.test(ua)
        ? 'Edge'
        : /OPR\//.test(ua)
            ? 'Opera'
            : /Firefox\//.test(ua)
                ? 'Firefox'
                : /Chrome\//.test(ua)
                    ? 'Chrome'
                    : /Safari\//.test(ua)
                        ? 'Safari'
                        : 'Otro'
    const so = /Android/.test(ua)
        ? 'Android'
        : /iPhone|iPad/.test(ua)
            ? 'iOS'
            : /Windows/.test(ua)
                ? 'Windows'
                : /Mac OS X/.test(ua)
                    ? 'macOS'
                    : /Linux/.test(ua)
                        ? 'Linux'
                        : 'Desconocido'
    return `${nav} · ${so}`
}

// "::ffff:190.129.1.5" es la forma IPv6 de una IPv4; mostramos solo "190.129.1.5".
const limpiarIp = (ip: string) => ip.replace(/^::ffff:/, '')

export default function AdminBitacora() {
    const navigate = useNavigate()
    const { token, cerrarSesion } = useAuth()
    const t = token ?? undefined

    const [evento, setEvento] = useState<'' | Evento>('')
    const [texto, setTexto] = useState('')
    const [correo, setCorreo] = useState('')
    const [pagina, setPagina] = useState(1)
    const [datos, setDatos] = useState<Pagina | null>(null)
    const [cargando, setCargando] = useState(true)
    const [error, setError] = useState('')

    const cargar = useCallback(async () => {
        setCargando(true)
        setError('')
        const params = new URLSearchParams({ pagina: String(pagina) })
        if (evento) params.set('evento', evento)
        if (correo) params.set('correo', correo)
        try {
            setDatos(await api<Pagina>(`/bitacora?${params.toString()}`, { token: t }))
        } catch (err) {
            if (err instanceof ApiError && err.status === 401) {
                await cerrarSesion()
                navigate('/ingresar', { state: { mensaje: 'Tu sesión venció. Ingresa de nuevo.' } })
                return
            }
            setError(err instanceof ApiError ? err.message : 'Ocurrió un error inesperado')
        } finally {
            setCargando(false)
        }
    }, [pagina, evento, correo, t, cerrarSesion, navigate])

    useEffect(() => {
        void cargar()
    }, [cargar])

    // Al cambiar un filtro volvemos a la primera página.
    function cambiarEvento(valor: '' | Evento) {
        setEvento(valor)
        setPagina(1)
    }

    function buscar(e: React.FormEvent) {
        e.preventDefault()
        setCorreo(texto.trim())
        setPagina(1)
    }

    return (
        <section className="mx-auto max-w-5xl px-4 py-8">
            <h1 className="text-3xl font-bold">Bitácora de accesos</h1>
            <p className="mt-2 text-sm text-madera-800">
                Registro de cada ingreso y salida del sistema: usuario, IP, navegador, fecha y hora.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
                <div className="flex gap-2">
                    {FILTROS.map((f) => (
                        <button
                            key={f.valor}
                            type="button"
                            aria-pressed={evento === f.valor}
                            onClick={() => cambiarEvento(f.valor)}
                            className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${evento === f.valor
                                    ? 'bg-barro-600 text-white'
                                    : 'border border-crema-200 bg-white hover:bg-crema-100'
                                }`}
                        >
                            {f.texto}
                        </button>
                    ))}
                </div>

                <form onSubmit={buscar} className="flex flex-1 gap-2 sm:max-w-sm">
                    <input
                        type="search"
                        value={texto}
                        onChange={(e) => setTexto(e.target.value)}
                        maxLength={150}
                        placeholder="Buscar por correo"
                        aria-label="Buscar por correo"
                        className="min-w-0 flex-1 rounded-full border border-crema-200 bg-white px-4 py-2 text-sm focus:border-barro-600 focus:outline-none"
                    />
                    <button
                        type="submit"
                        aria-label="Buscar"
                        className="rounded-full bg-madera-800 p-2.5 text-white hover:bg-madera-900"
                    >
                        <Search className="h-4 w-4" />
                    </button>
                </form>
            </div>

            {error && (
                <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">
                    {error}
                </p>
            )}
            {cargando && !datos && <p className="mt-8 text-madera-800">Cargando bitácora...</p>}

            {datos && (
                <>
                    <div className="mt-6 overflow-x-auto rounded-2xl border border-crema-200 bg-white">
                       <table className="w-full min-w-160 text-left text-sm">
                            <thead className="bg-crema-100 text-madera-800">
                                <tr>
                                    <th className="px-4 py-3 font-semibold">Fecha y hora</th>
                                    <th className="px-4 py-3 font-semibold">Usuario</th>
                                    <th className="px-4 py-3 font-semibold">Evento</th>
                                    <th className="px-4 py-3 font-semibold">IP</th>
                                    <th className="px-4 py-3 font-semibold">Navegador</th>
                                </tr>
                            </thead>
                            <tbody>
                                {datos.registros.map((r) => (
                                    <tr key={r.id} className="border-t border-crema-200">
                                        <td className="whitespace-nowrap px-4 py-3">{formatearFecha(r.fecha)}</td>
                                        <td className="px-4 py-3">{r.correo}</td>
                                        <td className="px-4 py-3">
                                            {r.evento === 'ingreso' ? (
                                                <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-1 text-xs font-semibold text-green-900">
                                                    <LogIn className="h-3.5 w-3.5" /> Ingreso
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 rounded-full bg-crema-200 px-2.5 py-1 text-xs font-semibold text-madera-800">
                                                    <LogOut className="h-3.5 w-3.5" /> Salida
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 font-mono text-xs">{limpiarIp(r.ip)}</td>
                                        {/* title: al pasar el mouse se ve el texto completo del navegador. */}
                                        <td className="px-4 py-3" title={r.navegador}>
                                            {resumirNavegador(r.navegador)}
                                        </td>
                                    </tr>
                                ))}
                                {datos.registros.length === 0 && (
                                    <tr>
                                        <td colSpan={5} className="px-4 py-8 text-center text-madera-800">
                                            No hay registros con estos filtros.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    <div className="mt-4 flex items-center justify-between text-sm text-madera-800">
                        <p>
                            {datos.total} registro{datos.total === 1 ? '' : 's'} · página {datos.pagina} de{' '}
                            {datos.paginas}
                        </p>
                        <div className="flex gap-2">
                            <button
                                type="button"
                                onClick={() => setPagina(pagina - 1)}
                                disabled={pagina <= 1 || cargando}
                                className="inline-flex items-center gap-1 rounded-full border border-crema-200 bg-white px-3 py-1.5 font-semibold hover:bg-crema-100 disabled:opacity-40"
                            >
                                <ChevronLeft className="h-4 w-4" /> Anterior
                            </button>
                            <button
                                type="button"
                                onClick={() => setPagina(pagina + 1)}
                                disabled={pagina >= datos.paginas || cargando}
                                className="inline-flex items-center gap-1 rounded-full border border-crema-200 bg-white px-3 py-1.5 font-semibold hover:bg-crema-100 disabled:opacity-40"
                            >
                                Siguiente <ChevronRight className="h-4 w-4" />
                            </button>
                        </div>
                    </div>
                </>
            )}
        </section>
    )
}