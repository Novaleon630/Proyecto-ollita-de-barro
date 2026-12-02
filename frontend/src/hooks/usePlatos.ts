import { useCallback, useEffect, useState } from 'react'
import { api } from '../lib/api'
import type { Plato } from '../types'

interface PlatoApi extends Omit<Plato, 'diaSemana' | 'nota' | 'imagenUrl'> {
  diaSemana: number | null
  nota: string | null
  imagenUrl: string | null
}

export function usePlatos() {
  const [platos, setPlatos] = useState<Plato[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  const cargar = useCallback(async () => {
    setError('')
    try {
      const datos = await api<PlatoApi[]>('/platos')
      setPlatos(
        datos.map((p) => ({
          ...p,
          diaSemana: p.diaSemana ?? undefined,
          nota: p.nota ?? undefined,
          imagenUrl: p.imagenUrl ?? undefined,
        })),
      )
    } catch {
      setError('No se pudo cargar el menú. Intenta de nuevo en unos minutos.')
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    void cargar()
  }, [cargar])

  return { platos, cargando, error }
}