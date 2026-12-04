import Reveal from './Reveal'
import { goToSection } from '../lib/scroll'

// Primera publicación de @ciento21.clothing
const aboutImg = '/assets/quienes-somos.webp'

export default function About() {
  return (
    <section
      id="quienes"
      className="bg-[#1b0c2d] px-5 py-24 sm:px-8 md:py-32"
    >
      <div className="mx-auto grid max-w-7xl items-center gap-12 md:grid-cols-2 md:gap-16">
        <Reveal className="relative order-2 md:order-1">
          <div className="overflow-hidden rounded-3xl ring-1 ring-white/15">
            <img
              src={aboutImg}
              alt="Buzo negro CIENTOVENTIUNO, cuello redondo en algodón"
              loading="lazy"
              className="aspect-[4/5] w-full object-cover transition-transform duration-700 hover:scale-105"
            />
          </div>
          <div className="absolute -bottom-5 -right-3 hidden rounded-2xl bg-grape px-6 py-4 shadow-[0_10px_30px_rgba(138,43,226,0.45)] sm:block">
            <span className="font-display text-2xl uppercase tracking-widest2 text-white">
              CIENTOVENTIUNO
            </span>
          </div>
        </Reveal>

        <Reveal delay={150} className="order-1 md:order-2">
          <span className="font-script text-4xl text-lila md:text-5xl">Quiénes somos</span>
          <h2 className="section-title mt-2">Streetwear con propósito</h2>
          <div className="mt-6 space-y-4 font-body text-chalk/85">
            <p>
              CIENTOVENTIUNO es una promesa. Nace del Salmo 121, donde Dios nos
              recuerda que nuestro socorro viene de Él y que nuestra vida existe
              por Él y para Él.
            </p>
            <p>
              Somos una marca de streetwear con una misión: llevar el evangelio
              de Jesús a las calles a través de lo que vestimos. Cada prenda es
              un mensaje que se lleva puesto, una semilla que puede llegar hasta
              el corazón más duro.
            </p>
            <p className="font-medium text-white">
              Creemos que Dios convierte los corazones de piedra en corazones
              vivos. Si una de nuestras prendas abre esa puerta, ya cumplió su
              propósito.
            </p>
          </div>
          <div className="mt-8 flex flex-wrap gap-4">
            <button type="button" onClick={goToSection('colecciones')} className="btn-primary">
              Ver Colección
            </button>
            <button type="button" onClick={goToSection('inicio')} className="btn-ghost">
              Inicio
            </button>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
