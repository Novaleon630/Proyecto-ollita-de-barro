import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { Ban, Check, Pencil, Plus, RotateCcw, Trash2, X } from 'lucide-react'
import Campo from '../components/Campo'
import { useAuth } from '../context/auth-context'
import { api, ApiError } from '../lib/api'
import { CLASE_BOTON, CLASE_INPUT } from '../lib/estilos'
import type { CategoriaPlato } from '../types'
import FotoPlato from '../components/FotoPlato'


interface PlatoAdmin {
  id: number
  nombre: string
  descripcion: string
  precio: number
  categoria: CategoriaPlato
  diaSemana: number | null
  nota: string | null
  disponible: boolean
  cupoDiario: number | null
  eliminadoEn: string | null
  imagenUrl: string | null
}

interface FormPlato {
  nombre: string
  descripcion: string
  precio: string
  categoria: CategoriaPlato
  diaSemana: string
  nota: string
  cupoDiario: string
  disponible: boolean
}

const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']

const FORM_VACIO: FormPlato = {
  nombre: '',
  descripcion: '',
  precio: '',
  categoria: 'almuerzo',
  diaSemana: '',
  nota: '',
  cupoDiario: '',
  disponible: true,
}

const CLASE_MINI =
  'inline-flex items-center gap-1 rounded-full border border-crema-200 px-3 py-1.5 text-sm font-semibold hover:bg-crema-100'

function aFormulario(p: PlatoAdmin): FormPlato {
  return {
    nombre: p.nombre,
    descripcion: p.descripcion,
    precio: String(p.precio),
    categoria: p.categoria,
    diaSemana: p.diaSemana === null ? '' : String(p.diaSemana),
    nota: p.nota ?? '',
    cupoDiario: p.cupoDiario === null ? '' : String(p.cupoDiario),
    disponible: p.disponible,
  }
}

function validar(f: FormPlato): string | null {
  if (!f.nombre.trim()) return 'Escribe el nombre del plato.'
  if (!/^\d+([.,]\d{1,2})?$/.test(f.precio.trim())) {
    return 'El precio debe ser un número con hasta 2 decimales.'
  }
  const precio = Number(f.precio.trim().replace(',', '.'))
  if (precio < 1 || precio > 9999) return 'El precio debe estar entre 1 y 9999 Bs.'
  if (f.cupoDiario.trim()) {
    const cupo = Number(f.cupoDiario)
    if (!/^\d+$/.test(f.cupoDiario.trim()) || cupo < 1 || cupo > 500) {
      return 'El cupo diario debe ser un número entero entre 1 y 500.'
    }
  }
  return null
}

function aCuerpo(f: FormPlato) {
  return {
    nombre: f.nombre.trim(),
    descripcion: f.descripcion.trim(),
    precio: Number(f.precio.trim().replace(',', '.')),
    categoria: f.categoria,
    diaSemana: f.categoria === 'almuerzo' && f.diaSemana ? Number(f.diaSemana) : null,
    nota: f.nota.trim() ? f.nota.trim() : null,
    cupoDiario: f.cupoDiario.trim() ? Number(f.cupoDiario) : null,
    disponible: f.disponible,
  }
}

export default function AdminPlatos() {
  const navigate = useNavigate()
  const { token, cerrarSesion } = useAuth()
  const t = token ?? undefined

  const [platos, setPlatos] = useState<PlatoAdmin[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [editando, setEditando] = useState<number | 'nuevo' | null>(null)
  const [form, setForm] = useState<FormPlato>(FORM_VACIO)
  const [guardando, setGuardando] = useState(false)

  const manejarError = useCallback(
    async (err: unknown) => {
      if (err instanceof ApiError && err.status === 401) {
        await cerrarSesion()
        navigate('/ingresar', { state: { mensaje: 'Tu sesión venció. Ingresa de nuevo.' } })
        return
      }
      setError(err instanceof ApiError ? err.message : 'Ocurrió un error inesperado')
    },
    [cerrarSesion, navigate],
  )

  const cargar = useCallback(async () => {
    try {
      setPlatos(await api<PlatoAdmin[]>('/platos/admin/todos', { token: t }))
    } catch (err) {
      await manejarError(err)
    } finally {
      setCargando(false)
    }
  }, [t, manejarError])

  useEffect(() => {
    void cargar()
  }, [cargar])

  async function ejecutar(accion: () => Promise<unknown>, mensajeOk: string): Promise<boolean> {
    setError('')
    setAviso('')
    try {
      await accion()
      setAviso(mensajeOk)
      await cargar()
      return true
    } catch (err) {
      await manejarError(err)
      return false
    }
  }

  function cambiar<K extends keyof FormPlato>(campo: K, valor: FormPlato[K]) {
    setForm((f) => ({ ...f, [campo]: valor }))
  }

  function abrirNuevo() {
    setForm(FORM_VACIO)
    setEditando('nuevo')
    setError('')
    setAviso('')
  }

  function abrirEdicion(p: PlatoAdmin) {
    setForm(aFormulario(p))
    setEditando(p.id)
    setError('')
    setAviso('')
  }

  async function guardar(e: FormEvent) {
    e.preventDefault()
    const problema = validar(form)
    if (problema) {
      setError(problema)
      return
    }
    const esNuevo = editando === 'nuevo'
    setGuardando(true)
    const ok = await ejecutar(
      () =>
        api(esNuevo ? '/platos' : `/platos/${editando}`, {
          metodo: esNuevo ? 'POST' : 'PATCH',
          cuerpo: aCuerpo(form),
          token: t,
        }),
      esNuevo ? 'Plato creado.' : 'Plato actualizado.',
    )
    setGuardando(false)
    if (ok) setEditando(null)
  }

  function alternarDisponible(p: PlatoAdmin) {
    void ejecutar(
      () => api(`/platos/${p.id}`, { metodo: 'PATCH', cuerpo: { disponible: !p.disponible }, token: t }),
      p.disponible ? `"${p.nombre}" marcado como agotado.` : `"${p.nombre}" disponible de nuevo.`,
    )
  }

  function eliminar(p: PlatoAdmin) {
    if (!window.confirm(`¿Eliminar "${p.nombre}"? Se oculta del menú, pero puedes restaurarlo después.`)) {
      return
    }
    void ejecutar(() => api(`/platos/${p.id}`, { metodo: 'DELETE', token: t }), `"${p.nombre}" eliminado.`)
  }

  function restaurar(p: PlatoAdmin) {
    void ejecutar(
      () => api(`/platos/${p.id}/restaurar`, { metodo: 'PATCH', token: t }),
      `"${p.nombre}" restaurado.`,
    )
  }

  return (
    <section className="mx-auto max-w-4xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Gestión de platos</h1>
        <button
          type="button"
          onClick={abrirNuevo}
          className="inline-flex items-center gap-2 rounded-full bg-barro-600 px-5 py-3 font-semibold text-white hover:bg-barro-700"
        >
          <Plus className="h-5 w-5" />
          Añadir nuevo plato
        </button>
      </div>
      <p className="mt-2 text-sm text-madera-800">
        Los cambios se ven al instante en el menú que ven los clientes.
      </p>

      {aviso && (
        <p role="status" className="mt-4 rounded-xl bg-green-50 p-3 text-sm text-green-800">
          {aviso}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">
          {error}
        </p>
      )}

      {editando !== null && (
        <form
          onSubmit={guardar}
          noValidate
          className="mt-6 space-y-4 rounded-2xl border border-crema-200 bg-white p-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">
              {editando === 'nuevo' ? 'Nuevo plato' : 'Editar plato'}
            </h2>
            <button
              type="button"
              onClick={() => setEditando(null)}
              aria-label="Cerrar formulario"
              className="rounded-full p-2 hover:bg-crema-200"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <Campo
            etiqueta="Nombre del plato"
            value={form.nombre}
            onChange={(e) => cambiar('nombre', e.target.value)}
            maxLength={120}
          />

          <label className="block">
            <span className="mb-1 block text-sm font-semibold">Descripción</span>
            <textarea
              value={form.descripcion}
              onChange={(e) => cambiar('descripcion', e.target.value)}
              rows={3}
              maxLength={1000}
              className={CLASE_INPUT}
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <Campo
              etiqueta="Precio (Bs)"
              value={form.precio}
              onChange={(e) => cambiar('precio', e.target.value)}
              inputMode="decimal"
            />
            <label className="block">
              <span className="mb-1 block text-sm font-semibold">Categoría</span>
              <select
                value={form.categoria}
                onChange={(e) => cambiar('categoria', e.target.value as CategoriaPlato)}
                className={CLASE_INPUT}
              >
                <option value="almuerzo">Almuerzo (lunes a viernes)</option>
                <option value="especial">Especial de fin de semana</option>
              </select>
            </label>

            {form.categoria === 'almuerzo' && (
              <label className="block">
                <span className="mb-1 block text-sm font-semibold">Día de la semana</span>
                <select
                  value={form.diaSemana}
                  onChange={(e) => cambiar('diaSemana', e.target.value)}
                  className={CLASE_INPUT}
                >
                  <option value="">Sin día fijo</option>
                  {[1, 2, 3, 4, 5].map((d) => (
                    <option key={d} value={d}>
                      {DIAS[d]}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <Campo
              etiqueta="Cupo diario (opcional)"
              value={form.cupoDiario}
              onChange={(e) => cambiar('cupoDiario', e.target.value.replace(/\D/g, ''))}
              inputMode="numeric"
              maxLength={3}
            />
          </div>

          <Campo
            etiqueta="Nota corta (opcional)"
            value={form.nota}
            onChange={(e) => cambiar('nota', e.target.value)}
            maxLength={120}
          />

          <label className="flex items-center gap-2 text-sm font-semibold">
            <input
              type="checkbox"
              checked={form.disponible}
              onChange={(e) => cambiar('disponible', e.target.checked)}
              className="h-4 w-4 accent-barro-600"
            />
            Disponible para pedir
          </label>

          <button type="submit" disabled={guardando} className={CLASE_BOTON}>
            {guardando ? 'Guardando...' : 'Guardar plato'}
          </button>
        </form>
      )}

      {cargando && <p className="mt-8 text-madera-800">Cargando platos...</p>}
      {!cargando && platos.length === 0 && (
        <p className="mt-8 text-madera-800">
          Aún no hay platos. Usa el botón "Añadir nuevo plato" para crear el primero.
        </p>
      )}

      <ul className="mt-8 space-y-3">
        {platos.map((p) => (
          <li
            key={p.id}
            className={`rounded-2xl border border-crema-200 bg-white p-4 ${p.eliminadoEn ? 'opacity-60' : ''
              }`}
          >
            <FotoPlato plato={p} onActualizado={cargar} />
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-serif text-lg font-bold">{p.nombre}</p>
                <p className="text-sm text-madera-800">
                  {p.categoria === 'almuerzo'
                    ? `Almuerzo${p.diaSemana ? ` - ${DIAS[p.diaSemana]}` : ''}`
                    : 'Especial de fin de semana'}
                  {` · Bs ${p.precio}`}
                  {p.cupoDiario ? ` · Cupo diario: ${p.cupoDiario}` : ''}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {!p.disponible && (
                    <span className="rounded-full bg-madera-800 px-3 py-1 text-xs font-semibold text-white">
                      Agotado
                    </span>
                  )}
                  {p.eliminadoEn && (
                    <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-800">
                      Eliminado
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {p.eliminadoEn ? (
                  <button type="button" onClick={() => restaurar(p)} className={CLASE_MINI}>
                    <RotateCcw className="h-4 w-4" />
                    Restaurar
                  </button>
                ) : (
                  <>
                    <button type="button" onClick={() => abrirEdicion(p)} className={CLASE_MINI}>
                      <Pencil className="h-4 w-4" />
                      Editar
                    </button>
                    <button type="button" onClick={() => alternarDisponible(p)} className={CLASE_MINI}>
                      {p.disponible ? <Ban className="h-4 w-4" /> : <Check className="h-4 w-4" />}
                      {p.disponible ? 'Marcar agotado' : 'Marcar disponible'}
                    </button>
                    <button type="button" onClick={() => eliminar(p)} className={CLASE_MINI}>
                      <Trash2 className="h-4 w-4" />
                      Eliminar
                    </button>
                  </>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}