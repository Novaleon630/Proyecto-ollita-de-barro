const VACIO = 'Todavía no hay datos en este período.'

export function GraficoBarras({
  datos,
  formato = (n: number) => String(n),
  color = 'bg-barro-500',
}: {
  datos: { etiqueta: string; valor: number }[]
  formato?: (valor: number) => string
  color?: string
}) {
  const max = Math.max(0, ...datos.map((d) => d.valor))
  if (datos.length === 0 || max === 0) {
    return <p className="py-10 text-center text-sm text-madera-800">{VACIO}</p>
  }

  const pocos = datos.length <= 10
  const salto = Math.ceil(datos.length / 8)
  const separacion = datos.length > 40 ? 'gap-px' : 'gap-1'

  return (
    <div>
      <p className="mb-1 text-xs text-madera-800">Máximo: {formato(max)}</p>
      <div className={`flex h-52 items-end border-b border-l border-crema-200 px-1 ${separacion}`}>
        {datos.map((d) => (
          <div
            key={d.etiqueta}
            title={`${d.etiqueta}: ${formato(d.valor)}`}
            className="flex h-full min-w-0 flex-1 flex-col items-center justify-end"
          >
            {pocos && d.valor > 0 && (
              <span className="mb-1 text-xs font-semibold">{formato(d.valor)}</span>
            )}
            <div
              className={`w-full rounded-t ${color}`}
              style={{ height: `${Math.max((d.valor / max) * 85, d.valor > 0 ? 2 : 0)}%` }}
            />
          </div>
        ))}
      </div>
      <div className={`flex px-1 pt-1 ${separacion}`}>
        {datos.map((d, i) => (
          <div
            key={d.etiqueta}
            className="min-w-0 flex-1 text-center text-[10px] leading-tight text-madera-800"
          >
            {pocos || i % salto === 0 ? (
              <span className="line-clamp-3 wrap-break-word">{d.etiqueta}</span>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  )
}

export function GraficoTorta({
  datos,
  formato = (n: number) => String(n),
}: {
  datos: { etiqueta: string; valor: number; color: string }[]
  formato?: (valor: number) => string
}) {
  const total = datos.reduce((s, d) => s + d.valor, 0)
  if (total === 0) {
    return <p className="py-10 text-center text-sm text-madera-800">{VACIO}</p>
  }

  let acumulado = 0
  const tramos = datos.map((d) => {
    const inicio = acumulado
    acumulado += (d.valor / total) * 100
    return `${d.color} ${inicio}% ${acumulado}%`
  })

  return (
    <div className="flex flex-wrap items-center justify-center gap-6">
      <div
        className="relative h-44 w-44 shrink-0 rounded-full"
        style={{ background: `conic-gradient(${tramos.join(', ')})` }}
        role="img"
        aria-label="Gráfico de torta"
      >
        <div className="absolute inset-9 flex items-center justify-center rounded-full bg-white text-center text-sm font-bold">
          {formato(total)}
        </div>
      </div>
      <ul className="space-y-2 text-sm">
        {datos.map((d) => (
          <li key={d.etiqueta} className="flex items-center gap-2">
            <span
              className="inline-block h-3 w-3 shrink-0 rounded-sm"
              style={{ backgroundColor: d.color }}
            />
            <span>
              {d.etiqueta}: <strong>{formato(d.valor)}</strong> ({Math.round((d.valor / total) * 100)}%)
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}