export const BASE_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

export class ApiError extends Error {
  status: number

  constructor(mensaje: string, status: number) {
    super(mensaje)
    this.status = status
  }
}

interface Opciones {
  metodo?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  cuerpo?: unknown
  token?: string
}

function extraerMensaje(datos: unknown): string | null {
  if (typeof datos === 'object' && datos !== null && 'message' in datos) {
    const m = (datos as { message: unknown }).message
    if (typeof m === 'string') return m
    if (Array.isArray(m)) return m.join('. ')
  }
  return null
}

export async function api<T>(ruta: string, opciones: Opciones = {}): Promise<T> {
  const { metodo = 'GET', cuerpo, token } = opciones

  let respuesta: Response
  try {
    respuesta = await fetch(`${BASE_URL}${ruta}`, {
      method: metodo,
      headers: {
        ...(cuerpo !== undefined && !(cuerpo instanceof FormData)
          ? { 'Content-Type': 'application/json' }
          : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body:
        cuerpo === undefined
          ? undefined
          : cuerpo instanceof FormData
            ? cuerpo
            : JSON.stringify(cuerpo),
    })
  } catch {
    throw new ApiError('No se pudo conectar con el servidor. Intenta de nuevo.', 0)
  }

  const datos: unknown = await respuesta.json().catch(() => null)

  if (!respuesta.ok) {
    throw new ApiError(extraerMensaje(datos) ?? 'Ocurrió un error inesperado', respuesta.status)
  }
  return datos as T
}