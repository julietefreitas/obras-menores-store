import { Link } from "@tanstack/react-router";
import { Framed } from "@/components/Framed";
import customBefore from "@/assets/custom-before.jpg";
import customAfter from "@/assets/custom-after.jpg";
import stylePet from "@/assets/style-pet.jpg";

export function PersonalizedSection() {
  return (
    <section className="section border-b border-border">
      <div className="container-x grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
        <div className="min-w-0 order-2 lg:order-1">
          <p className="eyebrow">Personalizados</p>
          <h2 className="mt-4 text-[clamp(2rem,5vw,3.25rem)] leading-[1.02]">
            E se a obra de arte fosse você?
          </h2>
          <p className="mt-5 max-w-md text-muted-foreground">
            Envie uma foto e transforme você, alguém especial ou seu pet em uma obra digna do
            banheiro.
          </p>
          <Link
            to="/personalizados"
            className="mt-8 inline-flex h-12 items-center justify-center bg-primary px-8 text-xs uppercase tracking-[0.16em] text-primary-foreground transition-opacity hover:opacity-90"
          >
            Criar meu quadro
          </Link>

          <div className="mt-10 grid gap-5 border-t border-border pt-8 sm:grid-cols-[120px_minmax(0,1fr)] sm:items-center">
            <Framed src={stylePet} alt="Cachorro em retrato clássico" ratio={3 / 4} />
            <div className="min-w-0">
              <h3 className="font-display text-2xl leading-tight">
                Seu pet também merece o trono.
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Cães e gatos transformados em nobreza — com a seriedade que eles claramente já
                acham que têm.
              </p>
            </div>
          </div>
        </div>

        <div className="order-1 grid grid-cols-2 items-center gap-4 lg:order-2 lg:gap-6">
          <figure className="min-w-0">
            <img
              src={customBefore}
              alt="Foto original enviada pelo cliente"
              loading="lazy"
              decoding="async"
              width={800}
              height={1000}
              className="aspect-3/4 w-full bg-canvas object-cover"
            />
            <figcaption className="eyebrow mt-3">Foto original</figcaption>
          </figure>
          <figure className="min-w-0">
            <Framed src={customAfter} alt="Arte personalizada em estilo clássico" ratio={3 / 4} />
            <figcaption className="eyebrow mt-3">Arte personalizada</figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
