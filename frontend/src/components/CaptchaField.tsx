import { RefreshCw } from 'lucide-react'
import type { Captcha } from '../hooks/useCaptcha'
import { CLASE_INPUT } from '../lib/estilos'

export default function CaptchaField({
  captcha,
  cargando,
  valor,
  onChange,
  onRecargar,
}: {
  captcha: Captcha | null
  cargando: boolean
  valor: string
  onChange: (valor: string) => void
  onRecargar: () => void
}) {
  return (
    <div>
      <span className="mb-1 block text-sm font-semibold">Verificación</span>
      <div className="flex items-center gap-3">
        <div className="flex h-[50px] w-[150px] items-center justify-center overflow-hidden rounded-lg border border-crema-200 bg-white">
          {captcha ? (
            <img src={captcha.imagen} alt="Código de verificación" className="h-full w-full" />
          ) : (
            <span className="text-xs text-madera-800">
              {cargando ? 'Cargando...' : 'No disponible'}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onRecargar}
          aria-label="Generar otra imagen"
          className="rounded-full p-2 hover:bg-crema-200"
        >
          <RefreshCw className={`h-5 w-5 text-barro-600 ${cargando ? 'animate-spin' : ''}`} />
        </button>
      </div>
      <input
        value={valor}
        onChange={(e) => onChange(e.target.value)}
        maxLength={10}
        autoComplete="off"
        placeholder="Escribe las letras de la imagen"
        className={`${CLASE_INPUT} mt-2`}
      />
    </div>
  )
}