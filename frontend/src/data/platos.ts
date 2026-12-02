import type { Plato } from '../types'

export const ALMUERZO_INCLUYE =
  'Incluye sopa del día (como sopa de maní, caldito de res o quinua), plato fuerte, postre y refresco hervido (linaza, mocochinchi o cebada).'

export const PLATOS: Plato[] = [
  {
    id: 1,
    nombre: 'Silpancho Paceño',
    descripcion:
      'Un filete de carne aplastado y apanado crocante, acompañado de una cama de arroz, papas fritas doradas, un huevo frito encima y su infaltable salsa de tomate, cebolla y locoto (llajwa picadita).',
    precio: 18,
    categoria: 'almuerzo',
    diaSemana: 1,
    disponible: true,
  },
  {
    id: 2,
    nombre: 'Majadito de Charque (o Pollo)',
    descripcion:
      'Arroz batido sazonado con urucú, acompañado de carne de charque deshilachada (o pollo), servido con plátano de freír (tajadas) y huevo frito.',
    precio: 18,
    categoria: 'almuerzo',
    diaSemana: 2,
    disponible: true,
  },
  {
    id: 3,
    nombre: 'Ají de Fideo con Carne',
    descripcion:
      'Fideo macarrón tostado y ahogado en un guiso concentrado de ají amarillo con carne picada, arvejas, papa y un toque de perejil fresco. ¡El clásico preferido de la mitad de semana!',
    precio: 18,
    categoria: 'almuerzo',
    diaSemana: 3,
    disponible: true,
  },
  {
    id: 4,
    nombre: 'Picante Mixto (Pollo y Lengua)',
    descripcion:
      'Una combinación tradicional con una presa de pollo y suave lengua de res bañadas en un ahogado denso de ají colorado, servido con chuño putti (con huevo y queso), papa cocida y sarsa.',
    precio: 20,
    categoria: 'almuerzo',
    diaSemana: 4,
    disponible: true,
  },
  {
    id: 5,
    nombre: 'Saice Tarijeño o Chicharrón de Trucha',
    descripcion:
      'Para cerrar la semana, dos opciones: carne picada en guiso de ají colorado sobre fideo y papa, o trozos de trucha fresca del Titicaca frita al sartén con chuño y ensalada.',
    precio: 20,
    categoria: 'almuerzo',
    diaSemana: 5,
    disponible: true,
  },
  {
    id: 6,
    nombre: 'Plato Paceño',
    nota: 'El rey de la casa',
    descripcion:
      'El plato emblemático paceño: choclo entero tierno y dulce, habas cocidas en su vaina, papas huayco cocidas con cáscara y una generosa tajada de queso frito dorado.',
    precio: 35,
    categoria: 'especial',
    disponible: true,
  },
  {
    id: 7,
    nombre: 'Chairo Paceño',
    nota: 'Plato único de mañana o mediodía',
    descripcion:
      'Sopa reconfortante y espesa a base de chuño martajado, mote de maíz, cecina (carne seca), nudo de cordero o res, zanahoria y hierbabuena.',
    precio: 15,
    categoria: 'especial',
    disponible: true,
  },
  {
    id: 8,
    nombre: 'Chicharrón de Cerdo',
    descripcion:
      'Jugosos trozos de carne de cerdo cocidos a fuego lento y dorados en su propia grasa, acompañados de mote de maíz blanco, papa hervida y su infaltable llajwa bien picosa.',
    precio: 40,
    categoria: 'especial',
    disponible: true,
  },
  {
    id: 9,
    nombre: 'Pique Macho',
    nota: 'Plato abundante para compartir',
    descripcion:
      'Una montaña de papas fritas cubierta con jugosos trozos de lomo de res, salchichas o chorizos, salteado con cebolla, tomate y locoto verde, coronado con huevo duro rodajado.',
    precio: 45,
    categoria: 'especial',
    disponible: true,
  },
  {
    id: 10,
    nombre: 'Fricasé de Cerdo',
    nota: 'Imperdible los domingos por la mañana',
    descripcion:
      'Caldo picante y bien condimentado de carne de cerdo suave, preparado con ají amarillo, mote de maíz hervido y chuño entero.',
    precio: 30,
    categoria: 'especial',
    disponible: true,
  },
]