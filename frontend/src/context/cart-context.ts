import { createContext, useContext } from 'react'
import type { Plato } from '../types'

export interface ItemCarrito {
  platoId: number
  nombre: string
  precio: number
  cantidad: number
  nota: string
}

export interface CarritoValor {
  items: ItemCarrito[]
  cantidadTotal: number
  total: number
  agregar: (plato: Plato) => void
  cambiarCantidad: (platoId: number, cantidad: number) => void
  cambiarNota: (platoId: number, nota: string) => void
  quitar: (platoId: number) => void
  vaciar: () => void
}

export const CarritoContext = createContext<CarritoValor | null>(null)

export function useCarrito(): CarritoValor {
  const ctx = useContext(CarritoContext)
  if (!ctx) throw new Error('useCarrito debe usarse dentro de CartProvider')
  return ctx
}