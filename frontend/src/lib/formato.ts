export function formatearBs(valor: number): string {
  return `Bs ${valor.toFixed(2)}`
}

export function formatearFecha(iso: string): string {
  return new Intl.DateTimeFormat('es-BO', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'America/La_Paz',
  }).format(new Date(iso))
}

// Fecha de hoy (más los días indicados) en Bolivia, con formato AAAA-MM-DD.
export function fechaBolivia(diasExtra = 0): string {
  const fecha = new Date(Date.now() + diasExtra * 24 * 60 * 60 * 1000)
  return fecha.toLocaleDateString('en-CA', { timeZone: 'America/La_Paz' })
}