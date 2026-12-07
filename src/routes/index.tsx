import { createFileRoute, Link } from "@tanstack/react-router";
import { Hero } from "@/components/Hero";
import { ProductGrid } from "@/components/ProductGrid";
import { KitCard } from "@/components/KitCard";
import { PersonalizedSection } from "@/components/PersonalizedSection";
import { Benefits } from "@/components/Benefits";
import { KITS, PRODUCTS } from "@/lib/catalog";
import petImg1 from "@/assets/pet-renaissance-1.jpg";
import petImg2 from "@/assets/pet-egypt-1.jpg";

const title = "Obras Menores — quadros engraçados para banheiro e lavabo";
const description =
  "Arte clássica com humor questionável para decorar banheiros e lavabos. Quadros prontos, kits e retratos personalizados a partir da sua foto.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <>
      <Hero />

      <section className="section border-b border-border">
        <div className="container-x">
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
            <div className="min-w-0">
              <p className="eyebrow">Mais vendidos</p>
              <h2 className="mt-3 text-[clamp(2rem,5vw,3rem)] leading-[1.02]">
                Os favoritos do banheiro
              </h2>
            </div>
            <Link
              to="/quadros"
              className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
            >
              Ver todos
            </Link>
          </div>
          <div className="mt-12">
            <ProductGrid products={PRODUCTS} />
          </div>
        </div>
      </section>

      <section className="section border-b border-border">
        <div className="container-x">
          <p className="eyebrow">Kits</p>
          <h2 className="mt-3 text-[clamp(2rem,5vw,3rem)] leading-[1.02]">Melhores juntos.</h2>
          <p className="mt-3 text-sm text-muted-foreground">
            Monte sua própria galeria particular.
          </p>
          <div className="mt-12 grid gap-12 lg:grid-cols-2 lg:gap-16">
            {KITS.map((kit) => (
              <KitCard key={kit.slug} kit={kit} />
            ))}
          </div>
        </div>
      </section>

      <PersonalizedSection />

      {/* Pet Portraits CTA */}
      <section className="section border-b border-border">
        <div className="container-x grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
          <div className="min-w-0">
            <p className="eyebrow">Patas Reais · Novo</p>
            <h2 className="mt-3 text-[clamp(2rem,5vw,3rem)] leading-[1.02]">
              Seu pet merece um quadro também.
            </h2>
            <p className="mt-4 text-muted-foreground">
              Envie uma foto e nossa IA transforma seu pet em arte renascentista.
              Prévia grátis — se amar, receba o quadro em casa.
            </p>
            <Link
              to="/pets"
              className="mt-8 inline-flex h-12 items-center justify-center bg-primary px-8 text-xs uppercase tracking-[0.16em] text-primary-foreground transition-opacity hover:opacity-90"
            >
              Criar retrato do meu pet
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <img src={petImg1} alt="Retrato renascentista de pet" className="aspect-[3/4] w-full bg-canvas object-cover" loading="lazy" />
            <img src={petImg2} alt="Retrato egípcio de pet" className="aspect-[3/4] w-full bg-canvas object-cover" loading="lazy" />
          </div>
        </div>
      </section>

      <section className="section border-b border-border">
        <div className="container-x max-w-2xl text-center">
          <p className="eyebrow">Presentes</p>
          <h2 className="mt-3 text-[clamp(1.75rem,4.5vw,2.75rem)] leading-[1.05]">
            O presente que ninguém espera.
          </h2>
          <p className="mt-4 text-muted-foreground">
            Casa nova, amigo secreto ou simplesmente alguém com um banheiro sem personalidade.
          </p>
          <Link
            to="/presentes"
            className="mt-8 inline-flex h-12 items-center justify-center border border-foreground px-8 text-xs uppercase tracking-[0.16em] transition-colors hover:bg-accent"
          >
            Encontrar um presente
          </Link>
        </div>
      </section>

      <Benefits />
    </>
  );
}
