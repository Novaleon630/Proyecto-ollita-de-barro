export type CategoriaPlato = 'almuerzo' | 'especial'

export interface Plato {
  id: number
  nombre: string
  descripcion: string
  precio: number
  categoria: CategoriaPlato
  diaSemana?: number
  nota?: string
  imagenUrl?: string
  disponible: boolean
}