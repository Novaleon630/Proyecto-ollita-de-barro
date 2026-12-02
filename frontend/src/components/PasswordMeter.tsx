import { evaluarPassword } from '../lib/passwordStrength'

const NIVELES = {
  debil: { texto: 'Débil', barras: 1, color: 'bg-red-600' },
  intermedio: { texto: 'Intermedia', barras: 2, color: 'bg-amber-500' },
  fuerte: { texto: 'Fuerte', barras: 3, color: 'bg-green-600' },
}

export default function PasswordMeter({ password }: { password: string }) {
  if (!password) return null
  const clave = evaluarPassword(password)
  const nivel = NIVELES[clave]

  return (
    <div className="mt-2">
      <div className="flex gap-1">
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className={`h-2 flex-1 rounded-full ${n <= nivel.barras ? nivel.color : 'bg-crema-200'}`}
          />
        ))}
      </div>
      <p className="mt-1 text-sm">
        Seguridad: <span className="font-semibold">{nivel.texto}</span>
      </p>
      {clave === 'debil' && (
        <p className="text-xs text-madera-800">
          Usa 8 o más caracteres combinando mayúsculas, minúsculas, números o símbolos.
        </p>
      )}
    </div>
  )
}