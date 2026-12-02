import { Link } from 'react-router'
import { Hammer } from 'lucide-react'

export default function EnConstruccion({ titulo }: { titulo: string }) {
  return (
    <section className="mx-auto max-w-xl px-4 py-20 text-center">
      <Hammer className="mx-auto h-12 w-12 text-barro-600" />
      <h1 className="mt-4 text-3xl font-bold">{titulo}</h1>
      <p className="mt-2 text-madera-800">Esta sección estará disponible muy pronto.</p>
      <Link
        to="/"
        className="mt-6 inline-block rounded-full bg-barro-600 px-6 py-3 font-semibold text-white hover:bg-barro-700"
      >
        Volver al inicio
      </Link>
    </section>
  )
}