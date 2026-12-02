import { BASE_URL } from './api'

const MAX_LADO = 1200

export function urlImagen(ruta: string): string {
  return `${BASE_URL}${ruta}`
}

// Reduce la foto en el navegador antes de enviarla: máximo 1200 px de lado, en JPG.
export async function reducirImagen(archivo: File): Promise<File> {
  if (!archivo.type.startsWith('image/')) throw new Error('Elige un archivo de imagen.')

  const bitmap = await createImageBitmap(archivo)
  const escala = Math.min(1, MAX_LADO / Math.max(bitmap.width, bitmap.height))
  const ancho = Math.round(bitmap.width * escala)
  const alto = Math.round(bitmap.height * escala)

  const lienzo = document.createElement('canvas')
  lienzo.width = ancho
  lienzo.height = alto
  const ctx = lienzo.getContext('2d')
  if (!ctx) throw new Error('No se pudo procesar la imagen.')
  ctx.drawImage(bitmap, 0, 0, ancho, alto)
  bitmap.close()

  const blob = await new Promise<Blob | null>((resolver) =>
    lienzo.toBlob(resolver, 'image/jpeg', 0.85),
  )
  if (!blob) throw new Error('No se pudo procesar la imagen.')

  const nombre = archivo.name.replace(/\.[^.]+$/, '') + '.jpg'
  return new File([blob], nombre, { type: 'image/jpeg' })
}