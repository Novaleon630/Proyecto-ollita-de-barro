import type { InputHTMLAttributes } from 'react'
import { CLASE_INPUT } from '../lib/estilos'

export default function Campo({
  etiqueta,
  ...props
}: { etiqueta: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold">{etiqueta}</span>
      <input {...props} className={CLASE_INPUT} />
    </label>
  )
}