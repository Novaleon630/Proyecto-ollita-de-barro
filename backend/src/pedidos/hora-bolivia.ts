const OFFSET_MS = 4 * 60 * 60 * 1000; // Bolivia: UTC-4, sin horario de verano
const DIA_MS = 24 * 60 * 60 * 1000;

export const DIAS_SEMANA = [
  'domingo',
  'lunes',
  'martes',
  'miercoles',
  'jueves',
  'viernes',
  'sabado',
];

// Devuelve una fecha cuyos campos UTC (getUTCHours, getUTCDay...) equivalen a la hora local de Bolivia.
function aHoraBolivia(fecha: Date): Date {
  return new Date(fecha.getTime() - OFFSET_MS);
}

export function diaSemanaBolivia(fecha: Date): number {
  return aHoraBolivia(fecha).getUTCDay();
}

export function minutosDelDiaBolivia(fecha: Date): number {
  const local = aHoraBolivia(fecha);
  return local.getUTCHours() * 60 + local.getUTCMinutes();
}

export function inicioDiaBolivia(fecha: Date): Date {
  const local = aHoraBolivia(fecha);
  return new Date(
    Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) + OFFSET_MS,
  );
}

export function finDiaBolivia(fecha: Date): Date {
  return new Date(inicioDiaBolivia(fecha).getTime() + DIA_MS);
}

export function textoAMinutos(texto: string): number {
  const [horas, minutos] = texto.split(':').map(Number);
  return horas * 60 + minutos;
}