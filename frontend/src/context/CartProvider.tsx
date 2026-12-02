import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import type { Plato } from '../types'
import { CarritoContext } from './cart-context'
import type { ItemCarrito } from './cart-context'

const CLAVE = 'ollita_carrito'
const MAX_POR_PLATO = 20

function leer(): ItemCarrito[] {
  try {
    const guardado = localStorage.getItem(CLAVE)
    if (!guardado) return []
    const datos: unknown = JSON.parse(guardado)
    return Array.isArray(datos) ? (datos as ItemCarrito[]) : []
  } catch {
    return []
  }
}

export default function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ItemCarrito[]>(leer)

  useEffect(() => {
    localStorage.setItem(CLAVE, JSON.stringify(items))
  }, [items])

  const agregar = useCallback((plato: Plato) => {
    setItems((prev) => {
      if (prev.some((i) => i.platoId === plato.id)) {
        return prev.map((i) =>
          i.platoId === plato.id
            ? { ...i, cantidad: Math.min(i.cantidad + 1, MAX_POR_PLATO) }
            : i,
        )
      }
      return [
        ...prev,
        { platoId: plato.id, nombre: plato.nombre, precio: plato.precio, cantidad: 1, nota: '' },
      ]
    })
  }, [])

  const cambiarCantidad = useCallback((platoId: number, cantidad: number) => {
    setItems((prev) =>
      cantidad < 1
        ? prev.filter((i) => i.platoId !== platoId)
        : prev.map((i) =>
            i.platoId === platoId ? { ...i, cantidad: Math.min(cantidad, MAX_POR_PLATO) } : i,
          ),
    )
  }, [])

  const cambiarNota = useCallback((platoId: number, nota: string) => {
    setItems((prev) => prev.map((i) => (i.platoId === platoId ? { ...i, nota } : i)))
  }, [])

  const quitar = useCallback((platoId: number) => {
    setItems((prev) => prev.filter((i) => i.platoId !== platoId))
  }, [])

  const vaciar = useCallback(() => setItems([]), [])

  const valor = useMemo(
    () => ({
      items,
      cantidadTotal: items.reduce((s, i) => s + i.cantidad, 0),
      total: Math.round(items.reduce((s, i) => s + i.precio * i.cantidad, 0) * 100) / 100,
      agregar,
      cambiarCantidad,
      cambiarNota,
      quitar,
      vaciar,
    }),
    [items, agregar, cambiarCantidad, cambiarNota, quitar, vaciar],
  )

  return <CarritoContext value={valor}>{children}</CarritoContext>
}