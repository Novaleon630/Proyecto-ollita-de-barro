import { Link } from 'react-router'
import {
  CalendarCheck,
  Clock,
  MapPin,
  MessageCircle,
  Phone,
  Store,
  UtensilsCrossed,
} from 'lucide-react'
import { RESTAURANTE } from '../config/restaurante'

const TELEFONO_LLAMADA = RESTAURANTE.telefono.replace(/\s/g, '')
const WHATSAPP = `https://wa.me/${RESTAURANTE.telefono.replace(/\D/g, '')}`

// Las fotos están en frontend/public/nosotros/. Todo lo que está en "public"
// se sirve desde la raíz del sitio, por eso la ruta empieza con "/nosotros/...".
const FOTOS = [
  {
    src: '/nosotros/local-frente.jpg',
    alt: 'Fachada de Ollita de Barro con mesas en la terraza y la pizarra del menú',
    titulo: 'Nuestra terraza',
    texto: 'Mesas al aire libre para disfrutar del almuerzo con el cielo paceño.',
  },
  {
    src: '/nosotros/local-adentro.jpg',
    alt: 'Salón de Ollita de Barro decorado con aguayos, un mural de llamas y fotos familiares',
    titulo: 'Nuestro salón',
    texto: 'Aguayos, fotos de la familia y un mural del altiplano: así se siente estar en casa.',
  },
]

const DATOS = [
  {
    icono: MapPin,
    titulo: 'Dirección',
    lineas: [
      RESTAURANTE.direccion,
      ...(RESTAURANTE.referencia ? [`Referencia: ${RESTAURANTE.referencia}`] : []),
    ],
  },
  {
    icono: Phone,
    titulo: 'Teléfono y WhatsApp',
    lineas: [RESTAURANTE.telefono, 'Para reservas y pedidos'],
  },
  {
    icono: Clock,
    titulo: 'Horarios de atención',
    lineas: [RESTAURANTE.horarioSemana, RESTAURANTE.horarioFinDeSemana],
  },
  {
    icono: Store,
    titulo: 'Modalidades',
    lineas: [RESTAURANTE.modalidades],
  },
]

export default function SobreNosotros() {
  return (
    <>
      <section className="bg-linear-to-br from-barro-700 to-madera-900 text-crema-50">
        <div className="mx-auto max-w-4xl px-4 py-14">
          <h1 className="text-4xl font-bold sm:text-5xl">Sobre nosotros</h1>
          <p className="mt-3 max-w-2xl text-lg text-crema-100">
            El sabor de casa, cocinado a fuego lento
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-12">
        <h2 className="text-3xl font-bold">Nuestra historia</h2>
        <p className="mt-5 leading-relaxed text-madera-800">
          {RESTAURANTE.nombre} nació de una convicción sencilla: la buena comida no tiene prisa.
          Todo comenzó en la cocina familiar, rescatando las recetas tradicionales de nuestra
          tierra paceña y el secreto que solo las ollas de barro saben guardar: ese calor
          envolvente que concentra los aromas, ablanda los ingredientes y convierte cada plato en
          un abrazo al alma.
        </p>
        <p className="mt-4 leading-relaxed text-madera-800">
          Lo que empezó como reuniones de domingo alrededor de la mesa, compartiendo platos típicos
          preparados con paciencia y cariño, creció gracias a las recomendaciones de amigos,
          vecinos y comensales que buscaban reencontrarse con el sabor auténtico de hogar en medio
          del ritmo acelerado de la ciudad.
        </p>
        <p className="mt-4 leading-relaxed text-madera-800">
          Hoy mantenemos intacta esa esencia. Seleccionamos ingredientes frescos de nuestros
          mercados locales, respetamos los tiempos de cocción tradicional y servimos cada plato con
          la calidez que caracteriza a La Paz. En {RESTAURANTE.nombre}, no solo vienes a comer;
          vienes a sentirte en casa.
        </p>
      </section>

      <section className="mx-auto max-w-4xl px-4 pb-12">
        <h2 className="text-3xl font-bold">Conoce nuestro local</h2>
        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          {FOTOS.map((foto) => (
            <figure
              key={foto.src}
              className="overflow-hidden rounded-2xl border border-crema-200 bg-white shadow-sm"
            >
              <img
                src={foto.src}
                alt={foto.alt}
                loading="lazy"
                className="aspect-4/3 w-full object-cover transition-transform duration-300 hover:scale-105"
              />
              <figcaption className="p-4">
                <p className="font-semibold text-barro-700">{foto.titulo}</p>
                <p className="text-sm text-madera-800">{foto.texto}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="bg-crema-100">
        <div className="mx-auto max-w-4xl px-4 py-12">
          <h2 className="text-3xl font-bold">Visítanos y haz tu pedido</h2>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {DATOS.map((d) => (
              <div key={d.titulo} className="flex items-start gap-4 rounded-2xl bg-white p-5">
                <d.icono className="mt-1 h-6 w-6 shrink-0 text-barro-600" />
                <div>
                  <p className="text-sm font-semibold text-barro-700">{d.titulo}</p>
                  {d.lineas.map((linea) => (
                    <p key={linea} className="text-madera-900">
                      {linea}
                    </p>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/menu"
              className="inline-flex items-center gap-2 rounded-full bg-barro-600 px-6 py-3 font-semibold text-white hover:bg-barro-700"
            >
              <UtensilsCrossed className="h-5 w-5" />
              Ver el menú
            </Link>
            <Link
              to="/reservas"
              className="inline-flex items-center gap-2 rounded-full border border-barro-600 px-6 py-3 font-semibold text-barro-700 hover:bg-crema-200"
            >
              <CalendarCheck className="h-5 w-5" />
              Reservar mesa
            </Link>
            <a
              href={WHATSAPP}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-barro-600 px-6 py-3 font-semibold text-barro-700 hover:bg-crema-200"
            >
              <MessageCircle className="h-5 w-5" />
              Escribir por WhatsApp
            </a>
            <a
              href={`tel:${TELEFONO_LLAMADA}`}
              className="inline-flex items-center gap-2 rounded-full border border-barro-600 px-6 py-3 font-semibold text-barro-700 hover:bg-crema-200"
            >
              <Phone className="h-5 w-5" />
              Llamar
            </a>
          </div>
        </div>
      </section>
    </>
  )
}